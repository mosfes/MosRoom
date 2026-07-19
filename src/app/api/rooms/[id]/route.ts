import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { z } from "zod";
import { RoomStatus } from "@prisma/client";

const roomSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional().nullable(),
  location: z.string().min(1),
  floor: z.string().optional().nullable(),
  capacity: z.number().int().positive(),
  equipment: z.array(z.string()),
  status: z.nativeEnum(RoomStatus),
});

export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const room = await prisma.room.findUnique({
      where: { id: params.id },
    });

    if (!room) {
      return NextResponse.json({ success: false, message: "Room not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: room });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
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

    if (existing && existing.id !== params.id) {
      return NextResponse.json({ success: false, message: "ชื่อห้องนี้มีอยู่แล้ว" }, { status: 400 });
    }

    const room = await prisma.room.update({
      where: { id: params.id },
      data: {
        ...parsedData,
        equipment: parsedData.equipment as any,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: "UPDATE",
        entity: "Room",
        entityId: room.id,
        detail: { updated: room } as any,
      }
    });

    return NextResponse.json({ success: true, data: room });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "ข้อมูลไม่ถูกต้อง", errors: error.errors },
        { status: 422 }
      );
    }
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
    }

    // Check if room has active bookings
    const activeBookings = await prisma.booking.count({
      where: {
        roomId: params.id,
        status: { in: ["PENDING", "APPROVED"] },
        startAt: { gte: new Date() }
      }
    });

    if (activeBookings > 0) {
      return NextResponse.json({ 
        success: false, 
        message: "ไม่สามารถลบห้องได้เนื่องจากมีการจองในอนาคตที่ยังไม่ถูกยกเลิก" 
      }, { status: 400 });
    }

    await prisma.room.delete({
      where: { id: params.id }
    });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: "DELETE",
        entity: "Room",
        entityId: params.id,
      }
    });

    return NextResponse.json({ success: true, message: "ลบห้องสำเร็จ" });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}
