import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalRooms,
      activeRooms,
      bookingsToday,
      pendingBookings,
      allBookings
    ] = await Promise.all([
      prisma.room.count(),
      prisma.room.count({ where: { status: "ACTIVE" } }),
      prisma.booking.count({
        where: {
          startAt: { gte: today, lt: new Date(today.getTime() + 24 * 60 * 60 * 1000) }
        }
      }),
      prisma.booking.count({ where: { status: "PENDING" } }),
      prisma.booking.findMany({
        where: { status: { in: ["APPROVED", "COMPLETED"] } },
        select: { startAt: true, endAt: true, roomId: true }
      })
    ]);

    // Calculate total hours
    let totalHours = 0;
    const roomUsage: Record<string, number> = {};
    
    allBookings.forEach(b => {
      const hours = (b.endAt.getTime() - b.startAt.getTime()) / (1000 * 60 * 60);
      totalHours += hours;
      roomUsage[b.roomId] = (roomUsage[b.roomId] || 0) + 1;
    });

    const mostBookedRoomId = Object.keys(roomUsage).reduce((a, b) => roomUsage[a] > roomUsage[b] ? a : b, "");
    
    let mostBookedRoom = null;
    if (mostBookedRoomId) {
      mostBookedRoom = await prisma.room.findUnique({ where: { id: mostBookedRoomId }, select: { name: true } });
    }

    // Chart Data (Last 7 days)
    const chartData = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const nextD = new Date(d);
      nextD.setDate(nextD.getDate() + 1);

      const count = await prisma.booking.count({
        where: {
          startAt: { gte: d, lt: nextD }
        }
      });
      chartData.push({
        name: `${d.getDate()}/${d.getMonth() + 1}`,
        bookings: count
      });
    }

    // Status ratio
    const statusCounts = await prisma.booking.groupBy({
      by: ['status'],
      _count: { status: true }
    });

    return NextResponse.json({
      success: true,
      data: {
        totalRooms,
        activeRooms,
        bookingsToday,
        pendingBookings,
        totalUsageHours: Math.round(totalHours),
        mostBookedRoom: mostBookedRoom?.name || "-",
        chartData,
        statusRatio: statusCounts.map(s => ({ name: s.status, value: s._count.status }))
      }
    });

  } catch (error) {
    console.error("Summary API Error:", error);
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}
