import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { z } from "zod";
import { RoomStatus } from "@prisma/client";

const roomSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  location: z.string().min(1),
  floor: z.string().optional(),
  capacity: z.number().int().positive(),
  equipment: z.array(z.string()),
  status: z.nativeEnum(RoomStatus).default(RoomStatus.ACTIVE),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status");
    const capacityStr = searchParams.get("capacity");
    const capacity = capacityStr ? parseInt(capacityStr, 10) : undefined;
    const availableStart = searchParams.get("availableStart");
    const availableEnd = searchParams.get("availableEnd");
    
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "10", 10);
    const skip = (page - 1) * limit;

    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { location: { contains: search } },
      ];
    }
    if (status) {
      where.status = status;
    }
    if (capacity) {
      where.capacity = { gte: capacity };
    }
    if (availableStart && availableEnd) {
      where.bookings = {
        none: {
          status: { in: ["PENDING", "APPROVED"] },
          AND: [
            { startAt: { lt: new Date(availableEnd) } },
            { endAt: { gt: new Date(availableStart) } }
          ]
        }
      };
    }

    const [rooms, total] = await Promise.all([
      prisma.room.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
      }),
      prisma.room.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: rooms,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error("GET /api/rooms error:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error", error: error?.message || String(error) },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
    }

    const body = await req.json();
    const parsedData = roomSchema.parse(body);

    const existing = await prisma.room.findUnique({
      where: { name: parsedData.name }
    });
    
    if (existing) {
      return NextResponse.json({ success: false, message: "ชื่อห้องนี้มีอยู่แล้ว" }, { status: 400 });
    }

    const room = await prisma.room.create({
      data: {
        ...parsedData,
        equipment: parsedData.equipment as any,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: "CREATE",
        entity: "Room",
        entityId: room.id,
        detail: { new: room } as any,
      }
    });

    return NextResponse.json({ success: true, data: room }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "ข้อมูลไม่ถูกต้อง", errors: error.errors },
        { status: 422 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}
