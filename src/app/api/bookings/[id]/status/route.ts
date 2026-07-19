import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { z } from "zod";
import { BookingStatus } from "@prisma/client";

const statusSchema = z.object({
  status: z.nativeEnum(BookingStatus),
  rejectionReason: z.string().optional().nullable(),
});

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
    }

    const body = await req.json();
    const parsedData = statusSchema.parse(body);

    const booking = await prisma.booking.findUnique({
      where: { id: params.id },
    });

    if (!booking) {
      return NextResponse.json({ success: false, message: "Booking not found" }, { status: 404 });
    }

    if (parsedData.status === "REJECTED" && !parsedData.rejectionReason) {
      return NextResponse.json({ success: false, message: "ต้องระบุเหตุผลเมื่อปฏิเสธการจอง" }, { status: 400 });
    }

    // Double check overlap if approving
    if (parsedData.status === "APPROVED") {
      const overlappingBookings = await prisma.booking.count({
        where: {
          roomId: booking.roomId,
          id: { not: params.id },
          status: { in: ["PENDING", "APPROVED"] },
          AND: [
            { startAt: { lt: booking.endAt } },
            { endAt: { gt: booking.startAt } }
          ]
        }
      });

      if (overlappingBookings > 0) {
        return NextResponse.json({ success: false, message: "ไม่สามารถอนุมัติได้ เนื่องจากห้องมีการจองในช่วงเวลาดังกล่าวแล้ว" }, { status: 409 });
      }
    }

    const updatedBooking = await prisma.booking.update({
      where: { id: params.id },
      data: {
        status: parsedData.status,
        rejectionReason: parsedData.status === "REJECTED" ? parsedData.rejectionReason : null,
      }
    });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: `UPDATE_STATUS_${parsedData.status}`,
        entity: "Booking",
        entityId: updatedBooking.id,
        detail: { status: parsedData.status, reason: parsedData.rejectionReason } as any,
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
