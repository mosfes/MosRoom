import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const querySchema = z.object({
  roomId: z.string(),
  startAt: z.string(),
  endAt: z.string(),
  excludeBookingId: z.string().optional(),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const roomId = searchParams.get("roomId");
    const startAt = searchParams.get("startAt");
    const endAt = searchParams.get("endAt");
    const excludeBookingId = searchParams.get("excludeBookingId");

    if (!roomId || !startAt || !endAt) {
      return NextResponse.json({ success: false, message: "Missing required parameters" }, { status: 400 });
    }

    const start = new Date(startAt);
    const end = new Date(endAt);

    if (start >= end) {
      return NextResponse.json({ success: false, message: "Invalid date range" }, { status: 400 });
    }

    const whereClause: any = {
      roomId,
      status: { in: ["PENDING", "APPROVED"] },
      AND: [
        { startAt: { lt: end } },
        { endAt: { gt: start } }
      ]
    };

    if (excludeBookingId) {
      whereClause.id = { not: excludeBookingId };
    }

    const overlappingBookings = await prisma.booking.count({
      where: whereClause
    });

    return NextResponse.json({
      success: true,
      data: {
        isAvailable: overlappingBookings === 0
      }
    });

  } catch (error) {
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}
