import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { z } from "zod";

const bookingSchema = z.object({
  title: z.string().min(1),
  purpose: z.string().optional(),
  attendeeCount: z.number().int().positive(),
  roomId: z.string(),
  startAt: z.string().datetime(),
  endAt: z.string().datetime(),
  note: z.string().optional(),
});

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "10", 10);
    const skip = (page - 1) * limit;

    const status = searchParams.get("status");
    const roomId = searchParams.get("roomId");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const search = searchParams.get("search");

    const where: any = {};

    // Booker sees only their own, Admin sees all
    if (session.role === "BOOKER") {
      where.userId = session.userId;
    }

    if (status) where.status = status;
    if (roomId) where.roomId = roomId;
    if (dateFrom) where.startAt = { gte: new Date(dateFrom) };
    if (dateTo) {
      where.endAt = where.endAt || {};
      where.endAt.lte = new Date(dateTo);
    }
    if (search) {
      where.OR = [
        { bookingCode: { contains: search } },
        { title: { contains: search } },
      ];
    }

    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        skip,
        take: limit,
        orderBy: { startAt: "desc" },
        include: {
          room: { select: { name: true, location: true } },
          user: { select: { name: true, email: true } },
        },
      }),
      prisma.booking.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: bookings,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsedData = bookingSchema.parse(body);

    const start = new Date(parsedData.startAt);
    const end = new Date(parsedData.endAt);
    const now = new Date();

    if (start < now) {
      return NextResponse.json({ success: false, message: "ไม่สามารถจองย้อนหลังได้" }, { status: 400 });
    }

    if (start >= end) {
      return NextResponse.json({ success: false, message: "เวลาสิ้นสุดต้องมากกว่าเวลาเริ่มต้น" }, { status: 400 });
    }

    const durationMinutes = (end.getTime() - start.getTime()) / (1000 * 60);
    if (durationMinutes < 30) {
      return NextResponse.json({ success: false, message: "กำหนดเวลาจองขั้นต่ำ 30 นาที" }, { status: 400 });
    }
    if (durationMinutes > 8 * 60) {
      return NextResponse.json({ success: false, message: "กำหนดเวลาจองสูงสุด 8 ชั่วโมง" }, { status: 400 });
    }

    const room = await prisma.room.findUnique({ where: { id: parsedData.roomId } });
    if (!room) {
      return NextResponse.json({ success: false, message: "ไม่พบห้องประชุม" }, { status: 404 });
    }
    if (room.status !== "ACTIVE") {
      return NextResponse.json({ success: false, message: "ห้องประชุมนี้ไม่เปิดให้ใช้งาน" }, { status: 400 });
    }
    if (parsedData.attendeeCount > room.capacity) {
      return NextResponse.json({ success: false, message: `จำนวนผู้เข้าร่วมเกินความจุของห้อง (สูงสุด ${room.capacity} คน)` }, { status: 400 });
    }

    // Checking overlaps using Transaction-like approach or just query before insert
    const overlappingBookings = await prisma.booking.count({
      where: {
        roomId: parsedData.roomId,
        status: { in: ["APPROVED", "COMPLETED"] },
        AND: [
          { startAt: { lt: end } },
          { endAt: { gt: start } }
        ]
      }
    });

    if (overlappingBookings > 0) {
      return NextResponse.json({ success: false, message: "ห้องนี้มีการจองในช่วงเวลาที่เลือกแล้ว" }, { status: 409 });
    }

    // Generate Booking Code BK-YYYYMMDD-XXXX
    const dateStr = now.getFullYear() + String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0');
    // Using a transaction to ensure no overlapping booking is created concurrently and safe booking code creation
    const booking = await prisma.$transaction(async (tx) => {
      const overlapCheck = await tx.booking.count({
        where: {
          roomId: parsedData.roomId,
          status: { in: ["APPROVED", "COMPLETED"] },
          AND: [
            { startAt: { lt: end } },
            { endAt: { gt: start } }
          ]
        }
      });
      if (overlapCheck > 0) {
        throw new Error("OVERLAP");
      }
      
      const countToday = await tx.booking.count({
        where: {
          bookingCode: { startsWith: `BK-${dateStr}` }
        }
      });
      
      const bookingCode = `BK-${dateStr}-${String(countToday + 1).padStart(4, '0')}`;
      
      return tx.booking.create({
        data: {
          ...parsedData,
          bookingCode,
          userId: session.userId,
          status: "APPROVED"
        }
      });
    });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: "CREATE",
        entity: "Booking",
        entityId: booking.id,
        detail: { new: booking } as any,
      }
    });

    return NextResponse.json({ success: true, data: booking }, { status: 201 });

  } catch (error) {
    if (error instanceof Error && error.message === "OVERLAP") {
      return NextResponse.json({ success: false, message: "ห้องนี้มีการจองในช่วงเวลาที่เลือกแล้ว" }, { status: 409 });
    }
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "ข้อมูลไม่ถูกต้อง", errors: error.errors },
        { status: 422 }
      );
    }
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}
