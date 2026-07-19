"use client";

import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button, Input, Link } from "@heroui/react";
import { CalendarDays, Eye, EyeOff } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

const loginSchema = z.object({
  identifier: z.string().min(1, "กรุณากรอกชื่อผู้ใช้หรืออีเมล"),
  password: z.string().min(1, "กรุณากรอกรหัสผ่าน"),
});

type LoginForm = z.infer<typeof loginSchema>;

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl");
  const [isVisible, setIsVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await res.json();
      
      if (result.success) {
        toast.success("เข้าสู่ระบบสำเร็จ");
        if (callbackUrl) {
          router.push(callbackUrl);
        } else if (result.data.role === "ADMIN") {
          router.push("/admin");
        } else {
          router.push("/dashboard");
        }
      } else {
        toast.error(result.message || "เข้าสู่ระบบไม่สำเร็จ");
      }
    } catch (error) {
      toast.error("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-8 rounded-large border border-outline shadow-sm flex flex-col gap-6">
      <div className="flex flex-col items-center text-center gap-2">
        <div className="p-2 bg-primary-sky rounded-xl text-white mb-2">
          <CalendarDays size={28} />
        </div>
        <h1 className="text-2xl font-bold">เข้าสู่ระบบ MosRoom</h1>
        <p className="text-muted">กรุณาเข้าสู่ระบบเพื่อดำเนินการต่อ</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Input
          {...register("identifier")}
          label="ชื่อผู้ใช้ หรือ อีเมล"
          placeholder="username / your@email.com"
          variant="faded"
          isInvalid={!!errors.identifier}
          errorMessage={errors.identifier?.message}
          radius="small"
        />

        <Input
          {...register("password")}
          label="รหัสผ่าน"
          placeholder="••••••••"
          variant="faded"
          type={isVisible ? "text" : "password"}
          isInvalid={!!errors.password}
          errorMessage={errors.password?.message}
          radius="small"
          endContent={
            <button className="focus:outline-none" type="button" onClick={() => setIsVisible(!isVisible)}>
              {isVisible ? (
                <EyeOff className="text-2xl text-default-400 pointer-events-none" />
              ) : (
                <Eye className="text-2xl text-default-400 pointer-events-none" />
              )}
            </button>
          }
        />

        <Button type="submit" color="primary" size="lg" radius="medium" isLoading={loading} className="mt-2">
          เข้าสู่ระบบ
        </Button>
      </form>


      <div className="text-center text-sm text-muted">
        <Link href="/" color="foreground">
          กลับสู่หน้าหลัก
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="flex justify-center items-center h-full">กำลังโหลด...</div>}>
      <LoginFormContent />
    </Suspense>
  );
}
