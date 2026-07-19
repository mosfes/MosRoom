import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const dateStr = searchParams.get("date"); // YYYY-MM-DD

    if (!dateStr) {
      return NextResponse.json(
        { success: false, message: "Missing 'date' parameter" },
        { status: 400 }
      );
    }

    // Parse date and build day boundaries in local time
    const dayStart = new Date(`${dateStr}T00:00:00`);
    const dayEnd = new Date(`${dateStr}T23:59:59.999`);

    if (isNaN(dayStart.getTime())) {
      return NextResponse.json(
        { success: false, message: "Invalid date format. Use YYYY-MM-DD" },
        { status: 400 }
      );
    }

    const search = searchParams.get("search");

    const where: any = { status: "ACTIVE" };
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { location: { contains: search } },
      ];
    }

    const rooms = await prisma.room.findMany({
      where,
      orderBy: { name: "asc" },
      include: {
        bookings: {
          where: {
            status: { in: ["PENDING", "APPROVED"] },
            AND: [
              { startAt: { lt: dayEnd } },
              { endAt: { gt: dayStart } },
            ],
          },
          orderBy: { startAt: "asc" },
          select: {
            id: true,
            title: true,
            startAt: true,
            endAt: true,
            status: true,
            bookingCode: true,
          },
        },
      },
    });

    return NextResponse.json({ success: true, data: rooms });
  } catch (error) {
    console.error("GET /api/rooms/schedule error:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}
