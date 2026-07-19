import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Starting DB Seed...");

  // Clear existing data (optional, but good for idempotent seeds)
  await prisma.auditLog.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.room.deleteMany();
  await prisma.user.deleteMany();

  // Create Users
  const passwordHashAdmin = await bcrypt.hash("admin1234", 12);
  const passwordHashBooker = await bcrypt.hash("booker1234", 12);

  const admin = await prisma.user.create({
    data: {
      name: "Admin User",
      username: "admin",
      email: "admin@admin.com",
      passwordHash: passwordHashAdmin,
      role: "ADMIN",
      department: "IT",
    },
  });

  const booker1 = await prisma.user.create({
    data: {
      name: "Booker One",
      username: "booker1",
      email: "booker@skyroom.local",
      passwordHash: passwordHashBooker,
      role: "BOOKER",
      department: "HR",
    },
  });

  const booker2 = await prisma.user.create({
    data: {
      name: "Booker Two",
      username: "booker2",
      email: "booker2@skyroom.local",
      passwordHash: passwordHashBooker,
      role: "BOOKER",
      department: "Marketing",
    },
  });

  const booker3 = await prisma.user.create({
    data: {
      name: "Booker Three",
      username: "booker3",
      email: "booker3@skyroom.local",
      passwordHash: passwordHashBooker,
      role: "BOOKER",
      department: "Sales",
    },
  });

  console.log("Users created");

  // Create Rooms
  const rooms = await Promise.all([
    prisma.room.create({
      data: {
        name: "Sky Boardroom",
        description: "Premium boardroom for executives",
        location: "Building A",
        floor: "15",
        capacity: 20,
        equipment: ["โปรเจกเตอร์", "Video Conference", "กระดานไวท์บอร์ด", "ไมโครโฟน"],
        status: "ACTIVE",
      },
    }),
    prisma.room.create({
      data: {
        name: "Cloud Meeting 1",
        description: "Standard meeting room",
        location: "Building A",
        floor: "12",
        capacity: 10,
        equipment: ["จอทีวี", "กระดานไวท์บอร์ด", "Wi-Fi"],
        status: "ACTIVE",
      },
    }),
    prisma.room.create({
      data: {
        name: "Cloud Meeting 2",
        description: "Standard meeting room",
        location: "Building A",
        floor: "12",
        capacity: 8,
        equipment: ["จอทีวี", "กระดานไวท์บอร์ด", "Wi-Fi"],
        status: "ACTIVE",
      },
    }),
    prisma.room.create({
      data: {
        name: "Ocean Studio",
        description: "Creative space for brainstorming",
        location: "Building B",
        floor: "5",
        capacity: 12,
        equipment: ["กระดานไวท์บอร์ด", "จอทีวี", "ลำโพง"],
        status: "ACTIVE",
      },
    }),
    prisma.room.create({
      data: {
        name: "Sun Briefing",
        description: "Small briefing room",
        location: "Building B",
        floor: "5",
        capacity: 6,
        equipment: ["จอทีวี", "Wi-Fi"],
        status: "ACTIVE",
      },
    }),
    prisma.room.create({
      data: {
        name: "Moon Pod 1",
        description: "Private pod for 1-2 person",
        location: "Building A",
        floor: "10",
        capacity: 2,
        equipment: ["Wi-Fi"],
        status: "ACTIVE",
      },
    }),
    prisma.room.create({
      data: {
        name: "Moon Pod 2",
        description: "Private pod for 1-2 person",
        location: "Building A",
        floor: "10",
        capacity: 2,
        equipment: ["Wi-Fi"],
        status: "ACTIVE",
      },
    }),
    prisma.room.create({
      data: {
        name: "Star Hall",
        description: "Large townhall space",
        location: "Building C",
        floor: "1",
        capacity: 100,
        equipment: ["โปรเจกเตอร์", "ไมโครโฟน", "ลำโพง", "Wi-Fi", "กล้องประชุม"],
        status: "MAINTENANCE", // One in maintenance
      },
    }),
  ]);

  console.log("Rooms created");

  // Create Bookings
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const makeDate = (daysOffset: number, hour: number, min: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() + daysOffset);
    d.setHours(hour, min, 0, 0);
    return d;
  };

  const getBookingCode = (index: number) => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const id = String(index).padStart(4, "0");
    return `BK-${yyyy}${mm}${dd}-${id}`;
  };

  // Generate 15 bookings
  await prisma.booking.create({
    data: {
      bookingCode: getBookingCode(1),
      title: "Weekly Sync (Past)",
      purpose: "Regular sync",
      attendeeCount: 8,
      startAt: makeDate(-2, 10, 0),
      endAt: makeDate(-2, 11, 0),
      status: "COMPLETED",
      roomId: rooms[1].id,
      userId: booker1.id,
    },
  });

  await prisma.booking.create({
    data: {
      bookingCode: getBookingCode(2),
      title: "Project Alpha Kickoff",
      purpose: "Kickoff meeting",
      attendeeCount: 15,
      startAt: makeDate(-1, 14, 0),
      endAt: makeDate(-1, 16, 0),
      status: "COMPLETED",
      roomId: rooms[0].id,
      userId: booker2.id,
    },
  });

  await prisma.booking.create({
    data: {
      bookingCode: getBookingCode(3),
      title: "Cancelled Meeting",
      purpose: "Not needed",
      attendeeCount: 5,
      startAt: makeDate(-1, 9, 0),
      endAt: makeDate(-1, 10, 0),
      status: "CANCELLED",
      roomId: rooms[2].id,
      userId: booker3.id,
    },
  });

  await prisma.booking.create({
    data: {
      bookingCode: getBookingCode(4),
      title: "Rejected Meeting",
      purpose: "Conflict with another event",
      attendeeCount: 10,
      startAt: makeDate(0, 9, 0),
      endAt: makeDate(0, 11, 0),
      status: "REJECTED",
      rejectionReason: "Room is reserved for VIP",
      roomId: rooms[1].id,
      userId: booker1.id,
    },
  });

  await prisma.booking.create({
    data: {
      bookingCode: getBookingCode(5),
      title: "Morning Standup",
      purpose: "Daily update",
      attendeeCount: 8,
      startAt: makeDate(0, 9, 30),
      endAt: makeDate(0, 10, 0),
      status: "APPROVED",
      roomId: rooms[2].id,
      userId: booker2.id,
    },
  });

  await prisma.booking.create({
    data: {
      bookingCode: getBookingCode(6),
      title: "Design Review",
      purpose: "Review new UI",
      attendeeCount: 5,
      startAt: makeDate(0, 13, 0),
      endAt: makeDate(0, 15, 0),
      status: "APPROVED",
      roomId: rooms[3].id,
      userId: booker3.id,
    },
  });

  await prisma.booking.create({
    data: {
      bookingCode: getBookingCode(7),
      title: "1-on-1",
      purpose: "Monthly check-in",
      attendeeCount: 2,
      startAt: makeDate(0, 15, 30),
      endAt: makeDate(0, 16, 30),
      status: "PENDING",
      roomId: rooms[5].id,
      userId: booker1.id,
    },
  });

  await prisma.booking.create({
    data: {
      bookingCode: getBookingCode(8),
      title: "Board Meeting",
      purpose: "Q3 Results",
      attendeeCount: 18,
      startAt: makeDate(1, 10, 0),
      endAt: makeDate(1, 12, 0),
      status: "APPROVED",
      roomId: rooms[0].id,
      userId: booker1.id,
    },
  });

  await prisma.booking.create({
    data: {
      bookingCode: getBookingCode(9),
      title: "Client Presentation",
      purpose: "Pitching new product",
      attendeeCount: 6,
      startAt: makeDate(1, 14, 0),
      endAt: makeDate(1, 15, 30),
      status: "PENDING",
      roomId: rooms[4].id,
      userId: booker2.id,
    },
  });

  await prisma.booking.create({
    data: {
      bookingCode: getBookingCode(10),
      title: "Team Lunch",
      purpose: "Just chatting",
      attendeeCount: 12,
      startAt: makeDate(2, 12, 0),
      endAt: makeDate(2, 13, 30),
      status: "APPROVED",
      roomId: rooms[3].id,
      userId: booker3.id,
    },
  });

  await prisma.booking.create({
    data: {
      bookingCode: getBookingCode(11),
      title: "Workshop",
      purpose: "Training",
      attendeeCount: 10,
      startAt: makeDate(2, 9, 0),
      endAt: makeDate(2, 16, 0),
      status: "PENDING",
      roomId: rooms[1].id,
      userId: booker1.id,
    },
  });

  await prisma.booking.create({
    data: {
      bookingCode: getBookingCode(12),
      title: "Interview",
      purpose: "Candidate A",
      attendeeCount: 2,
      startAt: makeDate(3, 10, 0),
      endAt: makeDate(3, 11, 0),
      status: "APPROVED",
      roomId: rooms[5].id,
      userId: booker2.id,
    },
  });

  await prisma.booking.create({
    data: {
      bookingCode: getBookingCode(13),
      title: "Interview",
      purpose: "Candidate B",
      attendeeCount: 2,
      startAt: makeDate(3, 11, 30),
      endAt: makeDate(3, 12, 30),
      status: "APPROVED",
      roomId: rooms[5].id,
      userId: booker2.id,
    },
  });

  await prisma.booking.create({
    data: {
      bookingCode: getBookingCode(14),
      title: "Brainstorming",
      purpose: "New features",
      attendeeCount: 8,
      startAt: makeDate(4, 14, 0),
      endAt: makeDate(4, 16, 0),
      status: "PENDING",
      roomId: rooms[3].id,
      userId: booker3.id,
    },
  });

  await prisma.booking.create({
    data: {
      bookingCode: getBookingCode(15),
      title: "End of Month Review",
      purpose: "Metrics",
      attendeeCount: 15,
      startAt: makeDate(5, 10, 0),
      endAt: makeDate(5, 11, 30),
      status: "PENDING",
      roomId: rooms[0].id,
      userId: booker1.id,
    },
  });

  console.log("Bookings created");
  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
