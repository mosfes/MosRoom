import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { z } from "zod";

const bookingUpdateSchema = z.object({
  title: z.string().min(1),
  purpose: z.string().optional().nullable(),
  attendeeCount: z.number().int().positive(),
  roomId: z.string(),
  startAt: z.string().datetime(),
  endAt: z.string().datetime(),
  note: z.string().optional().nullable(),
});

export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });

    const booking = await prisma.booking.findUnique({
      where: { id: params.id },
      include: {
        room: true,
        user: { select: { name: true, email: true, department: true } },
      }
    });

    if (!booking) {
      return NextResponse.json({ success: false, message: "Booking not found" }, { status: 404 });
    }

    if (session.role === "BOOKER" && booking.userId !== session.userId) {
      return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({ success: true, data: booking });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });

    const booking = await prisma.booking.findUnique({
      where: { id: params.id },
      include: { room: true }
    });

    if (!booking) return NextResponse.json({ success: false, message: "Booking not found" }, { status: 404 });

    if (session.role === "BOOKER" && booking.userId !== session.userId) {
      return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
    }

    // Only allow edit if it hasn't started yet
    if (new Date(booking.startAt) <= new Date()) {
      return NextResponse.json({ success: false, message: "ไม่สามารถแก้ไขการจองที่เริ่มหรือผ่านไปแล้วได้" }, { status: 400 });
    }

    const body = await req.json();
    const parsedData = bookingUpdateSchema.parse(body);

    const start = new Date(parsedData.startAt);
    const end = new Date(parsedData.endAt);

    if (start < new Date()) {
      return NextResponse.json({ success: false, message: "ไม่สามารถจองย้อนหลังได้" }, { status: 400 });
    }
    if (start >= end) {
      return NextResponse.json({ success: false, message: "เวลาสิ้นสุดต้องมากกว่าเวลาเริ่มต้น" }, { status: 400 });
    }

    const room = await prisma.room.findUnique({ where: { id: parsedData.roomId } });
    if (!room) return NextResponse.json({ success: false, message: "ไม่พบห้องประชุม" }, { status: 404 });

    if (parsedData.attendeeCount > room.capacity) {
      return NextResponse.json({ success: false, message: `จำนวนผู้เข้าร่วมเกินความจุของห้อง` }, { status: 400 });
    }

    // Checking overlaps excluding self
    const overlappingBookings = await prisma.booking.count({
      where: {
        roomId: parsedData.roomId,
        id: { not: params.id },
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

    const updatedBooking = await prisma.booking.update({
      where: { id: params.id },
      data: {
        ...parsedData,
        status: "APPROVED",
      }
    });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: "UPDATE",
        entity: "Booking",
        entityId: updatedBooking.id,
        detail: { updated: updatedBooking } as any,
      }
    });

    return NextResponse.json({ success: true, data: updatedBooking });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ success: false, message: "ข้อมูลไม่ถูกต้อง", errors: error.errors }, { status: 422 });
    }
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });

    const booking = await prisma.booking.findUnique({
      where: { id: params.id },
    });

    if (!booking) return NextResponse.json({ success: false, message: "Booking not found" }, { status: 404 });

    if (session.role === "BOOKER" && booking.userId !== session.userId) {
      return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
    }

    if (new Date(booking.startAt) <= new Date() && session.role !== "ADMIN") {
      return NextResponse.json({ success: false, message: "ไม่สามารถยกเลิกการจองที่เริ่มหรือผ่านไปแล้วได้" }, { status: 400 });
    }

    // Soft Delete (Cancel)
    const updatedBooking = await prisma.booking.update({
      where: { id: params.id },
      data: { status: "CANCELLED" }
    });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: "CANCEL",
        entity: "Booking",
        entityId: updatedBooking.id,
      }
    });

    return NextResponse.json({ success: true, message: "ยกเลิกการจองสำเร็จ" });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}
