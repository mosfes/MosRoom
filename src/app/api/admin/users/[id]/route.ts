import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import bcrypt from "bcryptjs";
import { z } from "zod";

const updateUserSchema = z.object({
  name: z.string().min(1, "กรุณากรอกชื่อ-นามสกุล"),
  username: z.string().min(1, "กรุณากรอกชื่อผู้ใช้"),
  email: z.string().email("รูปแบบอีเมลไม่ถูกต้อง"),
  password: z.string().optional().nullable(),
  role: z.enum(["ADMIN", "BOOKER"]).default("BOOKER"),
});

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
    }

    const id = params.id;
    const body = await req.json();
    const data = updateUserSchema.parse(body);

    const existingUser = await prisma.user.findUnique({ where: { id } });
    if (!existingUser) {
      return NextResponse.json({ success: false, message: "ไม่พบผู้ใช้งาน" }, { status: 404 });
    }

    // Check if email or username is already taken by someone else
    const duplicateUser = await prisma.user.findFirst({
      where: {
        AND: [
          { id: { not: id } },
          { OR: [{ email: data.email }, { username: data.username }] }
        ]
      }
    });

    if (duplicateUser) {
      return NextResponse.json(
        { success: false, message: "อีเมลหรือชื่อผู้ใช้นี้ถูกใช้งานแล้ว" },
        { status: 400 }
      );
    }

    const updateData: any = {
      name: data.name,
      username: data.username,
      email: data.email,
      role: data.role as any,
    };

    if (data.password && data.password.trim() !== "") {
      updateData.passwordHash = await bcrypt.hash(data.password, 12);
    }

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        role: true,
      }
    });

    return NextResponse.json({
      success: true,
      message: "อัปเดตผู้ใช้งานสำเร็จ",
      data: user,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: "ข้อมูลไม่ถูกต้อง", errors: error.errors },
        { status: 422 }
      );
    }
    return NextResponse.json(
      { success: false, message: "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
    }

    const id = params.id;

    if (session.userId === id) {
      return NextResponse.json({ success: false, message: "ไม่สามารถลบบัญชีของตัวเองได้" }, { status: 400 });
    }

    const existingUser = await prisma.user.findUnique({ where: { id } });
    if (!existingUser) {
      return NextResponse.json({ success: false, message: "ไม่พบผู้ใช้งาน" }, { status: 404 });
    }

    await prisma.$transaction([
      prisma.booking.deleteMany({ where: { userId: id } }),
      prisma.user.delete({ where: { id } })
    ]);

    return NextResponse.json({
      success: true,
      message: "ลบผู้ใช้งานเรียบร้อยแล้ว",
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์" },
      { status: 500 }
    );
  }
}
