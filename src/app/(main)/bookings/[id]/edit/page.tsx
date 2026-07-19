"use client";

import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button, Input, Select, SelectItem, Textarea, Link } from "@heroui/react";
import { ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { format } from "date-fns";

const bookingSchema = z.object({
  title: z.string().min(1, "กรุณาระบุหัวข้อการประชุม"),
  purpose: z.string().optional(),
  roomId: z.string().min(1, "กรุณาเลือกห้องประชุม"),
  date: z.string().min(1, "กรุณาระบุวันที่"),
  startTime: z.string().min(1, "กรุณาระบุเวลาเริ่ม"),
  endTime: z.string().min(1, "กรุณาระบุเวลาสิ้นสุด"),
  attendeeCount: z.string().transform(val => parseInt(val, 10)).refine(val => val > 0, "จำนวนผู้เข้าร่วมต้องมากกว่า 0"),
  note: z.string().optional(),
});

type BookingForm = z.infer<typeof bookingSchema>;

export default function EditBookingPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  
  const [rooms, setRooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isChecking, setIsChecking] = useState(false);
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [conflictMessage, setConflictMessage] = useState("");

  const {
    register,
    handleSubmit,
    control,
    watch,
    reset,
    formState: { errors },
  } = useForm<BookingForm>({
    resolver: zodResolver(bookingSchema),
  });

  const selectedRoomId = watch("roomId");
  const selectedDate = watch("date");
  const selectedStartTime = watch("startTime");
  const selectedEndTime = watch("endTime");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [roomsRes, bookingRes] = await Promise.all([
          fetch("/api/rooms?status=ACTIVE&limit=100"),
          fetch(`/api/bookings/${params.id}`)
        ]);
        
        const roomsData = await roomsRes.json();
        const bookingData = await bookingRes.json();
        
        if (roomsData.success) {
          setRooms(roomsData.data);
        }
        
        if (bookingData.success) {
          const b = bookingData.data;
          
          if (new Date(b.startAt) <= new Date()) {
            toast.error("ไม่สามารถแก้ไขการจองที่เริ่มหรือผ่านไปแล้วได้");
            router.push(`/bookings/${params.id}`);
            return;
          }

          reset({
            title: b.title,
            purpose: b.purpose || "",
            roomId: b.roomId,
            date: format(new Date(b.startAt), "yyyy-MM-dd"),
            startTime: format(new Date(b.startAt), "HH:mm"),
            endTime: format(new Date(b.endAt), "HH:mm"),
            attendeeCount: b.attendeeCount.toString(),
            note: b.note || "",
          });
        } else {
          toast.error("ดึงข้อมูลไม่สำเร็จ");
          router.push("/bookings");
        }
      } catch (error) {
        toast.error("เกิดข้อผิดพลาดในการโหลดข้อมูล");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [params.id, reset, router]);

  const checkAvailability = async () => {
    if (!selectedRoomId || !selectedDate || !selectedStartTime || !selectedEndTime) return;

    setIsChecking(true);
    setConflictMessage("");
    try {
      const startAt = new Date(`${selectedDate}T${selectedStartTime}:00`).toISOString();
      const endAt = new Date(`${selectedDate}T${selectedEndTime}:00`).toISOString();

      const res = await fetch(`/api/rooms/availability?roomId=${selectedRoomId}&startAt=${startAt}&endAt=${endAt}&excludeBookingId=${params.id}`);
      const data = await res.json();

      if (data.success) {
        setIsAvailable(data.data.isAvailable);
        if (data.data.isAvailable) {
          toast.success("ห้องว่าง! สามารถจองได้");
        } else {
          setConflictMessage("ห้องนี้มีการจองในช่วงเวลาที่เลือกแล้ว กรุณาเลือกเวลาใหม่หรือเลือกห้องอื่น");
        }
      } else {
        toast.error(data.message || "เกิดข้อผิดพลาดในการตรวจสอบ");
      }
    } catch (error) {
      toast.error("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setIsChecking(false);
    }
  };

  const onSubmit = async (data: BookingForm) => {
    if (isAvailable === false) {
      toast.error("ไม่สามารถจองได้เนื่องจากห้องไม่ว่าง");
      return;
    }

    setIsSubmitting(true);
    try {
      const startAt = new Date(`${data.date}T${data.startTime}:00`).toISOString();
      const endAt = new Date(`${data.date}T${data.endTime}:00`).toISOString();

      const res = await fetch(`/api/bookings/${params.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: data.title,
          purpose: data.purpose,
          roomId: data.roomId,
          startAt,
          endAt,
          attendeeCount: data.attendeeCount,
          note: data.note,
        }),
      });

      const result = await res.json();
      
      if (result.success) {
        toast.success("แก้ไขการจองเรียบร้อยแล้ว");
        router.push(`/bookings/${params.id}`);
      } else {
        if (result.status === 409) {
          setIsAvailable(false);
          setConflictMessage(result.message);
        }
        toast.error(result.message || "เกิดข้อผิดพลาดในการแก้ไข");
      }
    } catch (error) {
      toast.error("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (isAvailable !== null && !loading) setIsAvailable(null);
  }, [selectedRoomId, selectedDate, selectedStartTime, selectedEndTime]);

  if (loading) {
    return <div className="p-10 text-center text-muted animate-pulse">กำลังโหลดข้อมูล...</div>;
  }

  return (
    <div className="max-w-3xl mx-auto w-full p-6">
      <Button as={Link} href={`/bookings/${params.id}`} variant="light" startContent={<ArrowLeft size={16} />} className="mb-6 -ml-4">
        กลับหน้ารายละเอียด
      </Button>

      <div className="mb-8">
        <h1 className="text-3xl font-bold">แก้ไขการจอง</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="bg-white p-6 rounded-large border border-outline shadow-sm flex flex-col gap-5">
        <Input
          {...register("title")}
          label="หัวข้อการประชุม"
          variant="bordered"
          isInvalid={!!errors.title}
          errorMessage={errors.title?.message}
          radius="small"
        />
        
        <Controller
          name="roomId"
          control={control}
          render={({ field }) => (
            <Select
              label="ห้องประชุม"
              variant="bordered"
              radius="small"
              selectedKeys={field.value ? [field.value] : []}
              onChange={field.onChange}
              isInvalid={!!errors.roomId}
              errorMessage={errors.roomId?.message}
            >
              {rooms.map((room) => (
                <SelectItem key={room.id} value={room.id}>
                  {room.name} (จุได้ {room.capacity} คน)
                </SelectItem>
              ))}
            </Select>
          )}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            {...register("date")}
            type="date"
            label="วันที่"
            variant="bordered"
            isInvalid={!!errors.date}
            errorMessage={errors.date?.message}
            radius="small"
            min={new Date().toISOString().split("T")[0]}
          />
          <Input
            {...register("startTime")}
            type="time"
            label="เวลาเริ่ม"
            variant="bordered"
            isInvalid={!!errors.startTime}
            errorMessage={errors.startTime?.message}
            radius="small"
          />
          <Input
            {...register("endTime")}
            type="time"
            label="เวลาสิ้นสุด"
            variant="bordered"
            isInvalid={!!errors.endTime}
            errorMessage={errors.endTime?.message}
            radius="small"
          />
        </div>

        <div className="flex gap-4 items-center">
          <Button 
            type="button" 
            color="secondary" 
            variant="flat" 
            radius="small" 
            onClick={checkAvailability}
            isLoading={isChecking}
          >
            ตรวจสอบเวลาว่าง
          </Button>
          
          {isAvailable === true && (
            <div className="flex items-center gap-2 text-success-leaf bg-success-soft px-3 py-1.5 rounded-medium">
              <CheckCircle2 size={18} />
              <span className="text-sm font-medium">ห้องว่าง</span>
            </div>
          )}
        </div>

        {isAvailable === false && (
          <div className="p-4 bg-danger-soft border border-danger-coral/20 rounded-medium text-danger-coral flex gap-3 items-start">
            <AlertCircle size={20} className="shrink-0 mt-0.5" />
            <p className="text-sm font-medium">{conflictMessage}</p>
          </div>
        )}

        <Input
          {...register("attendeeCount")}
          type="number"
          label="จำนวนผู้เข้าร่วม (คน)"
          variant="bordered"
          isInvalid={!!errors.attendeeCount}
          errorMessage={errors.attendeeCount?.message}
          radius="small"
        />

        <Textarea
          {...register("purpose")}
          label="วัตถุประสงค์ (ไม่บังคับ)"
          variant="bordered"
          radius="small"
        />

        <Button 
          type="submit" 
          color="primary" 
          size="lg" 
          radius="medium" 
          className="mt-4"
          isLoading={isSubmitting}
          isDisabled={isAvailable === false}
        >
          บันทึกการแก้ไข
        </Button>
      </form>
    </div>
  );
}
