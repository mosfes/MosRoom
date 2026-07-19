"use client";

import { useEffect, useState } from "react";
import { Button, Input } from "@heroui/react";
import { User } from "lucide-react";
import { toast } from "sonner";

export default function ProfilePage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setUser(data.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-10 text-center text-muted animate-pulse">กำลังโหลดข้อมูล...</div>;
  }

  if (!user) return null;

  return (
    <div className="max-w-2xl mx-auto w-full p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">ข้อมูลโปรไฟล์</h1>
        <p className="text-muted mt-1">คุณสามารถดูข้อมูลของคุณได้ที่นี่ (ฟังก์ชันแก้ไขจะเปิดให้ใช้งานเร็วๆนี้)</p>
      </div>

      <div className="bg-white p-8 rounded-large border border-outline shadow-sm flex flex-col gap-6">
        <div className="flex justify-center mb-4">
          <div className="w-24 h-24 bg-sky-soft text-primary-sky rounded-full flex items-center justify-center">
            <User size={48} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Input
            label="ชื่อ-นามสกุล"
            value={user.name}
            isReadOnly
            variant="flat"
            radius="small"
          />
          <Input
            label="อีเมล"
            value={user.email}
            isReadOnly
            variant="flat"
            radius="small"
          />
          <Input
            label="แผนก"
            value={user.department || "-"}
            isReadOnly
            variant="flat"
            radius="small"
          />
          <Input
            label="เบอร์โทรศัพท์"
            value={user.phone || "-"}
            isReadOnly
            variant="flat"
            radius="small"
          />
          <Input
            label="บทบาท"
            value={user.role}
            isReadOnly
            variant="flat"
            radius="small"
          />
        </div>
      </div>
    </div>
  );
}
