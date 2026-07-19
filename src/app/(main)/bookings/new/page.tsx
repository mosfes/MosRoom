"use client";

import { Suspense, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button, Input, Select, SelectItem, Textarea } from "@heroui/react";
import { CalendarDays, MapPin, Users, Building2, CheckCircle2, AlertCircle } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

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

function BookingFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRoomId = searchParams.get("roomId") || "";
  const initialDate = searchParams.get("date") || "";
  const initialStartTime = searchParams.get("startTime") || "";
  const initialEndTime = searchParams.get("endTime") || "";

  const [rooms, setRooms] = useState<any[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [isChecking, setIsChecking] = useState(false);
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [conflictMessage, setConflictMessage] = useState("");

  // Managed independently to avoid HeroUI date/time input issues
  const [selectedRoomId, setSelectedRoomId] = useState(initialRoomId);
  const [dateValue, setDateValue] = useState(initialDate);
  const [startTimeValue, setStartTimeValue] = useState(initialStartTime);
  const [endTimeValue, setEndTimeValue] = useState(initialEndTime);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<BookingForm>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      roomId: initialRoomId,
    }
  });

  const selectedRoom = rooms.find(r => r.id === selectedRoomId);

  useEffect(() => {
    fetch("/api/rooms?status=ACTIVE&limit=100")
      .then(res => res.json())
      .then(data => {
        if (data.success) setRooms(data.data);
      })
      .finally(() => setLoadingRooms(false));
  }, []);

  // Sync local state into react-hook-form whenever values change
  useEffect(() => {
    setValue("date", dateValue, { shouldValidate: !!dateValue });
  }, [dateValue, setValue]);

  useEffect(() => {
    setValue("startTime", startTimeValue, { shouldValidate: !!startTimeValue });
  }, [startTimeValue, setValue]);

  useEffect(() => {
    setValue("endTime", endTimeValue, { shouldValidate: !!endTimeValue });
  }, [endTimeValue, setValue]);

  // Reset availability when any key field changes
  useEffect(() => {
    setIsAvailable(null);
    setConflictMessage("");
  }, [selectedRoomId, dateValue, startTimeValue, endTimeValue]);

  const checkAvailability = async () => {
    if (!selectedRoomId || !dateValue || !startTimeValue || !endTimeValue) {
      const missing = [];
      if (!selectedRoomId) missing.push("ห้อง");
      if (!dateValue) missing.push("วันที่");
      if (!startTimeValue) missing.push("เวลาเริ่ม");
      if (!endTimeValue) missing.push("เวลาสิ้นสุด");
      toast.warning(`กรุณาระบุ ${missing.join(", ")} ให้ครบถ้วนก่อนตรวจสอบ`);
      return;
    }

    setIsChecking(true);
    setConflictMessage("");
    try {
      const startAt = new Date(`${dateValue}T${startTimeValue}:00`).toISOString();
      const endAt = new Date(`${dateValue}T${endTimeValue}:00`).toISOString();

      const res = await fetch(`/api/rooms/availability?roomId=${selectedRoomId}&startAt=${startAt}&endAt=${endAt}`);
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

      const res = await fetch("/api/bookings", {
        method: "POST",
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
        toast.success("จองห้องประชุมเรียบร้อยแล้ว");
        router.push("/bookings");
      } else {
        if (result.status === 409) {
          setIsAvailable(false);
          setConflictMessage(result.message);
        }
        toast.error(result.message || "เกิดข้อผิดพลาดในการจอง");
      }
    } catch (error) {
      toast.error("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setIsSubmitting(false);
    }
  };

  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="max-w-4xl mx-auto w-full p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">จองห้องประชุม</h1>
        <p className="text-muted mt-1">กรอกรายละเอียดเพื่อจองห้องประชุม</p>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2">
          <form onSubmit={handleSubmit(onSubmit)} className="bg-white p-6 rounded-large border border-outline shadow-sm flex flex-col gap-5">
            <Input
              {...register("title")}
              label="หัวข้อการประชุม"
              placeholder="เช่น ประชุมวางแผนไตรมาสที่ 3"
              variant="bordered"
              isInvalid={!!errors.title}
              errorMessage={errors.title?.message}
              radius="small"
            />

            <Select
              key={loadingRooms ? "loading" : "loaded"}
              label="ห้องประชุม"
              placeholder="เลือกห้องประชุม"
              variant="bordered"
              radius="small"
              selectedKeys={selectedRoomId ? [selectedRoomId] : []}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedRoomId(val);
                setValue("roomId", val, { shouldValidate: true });
              }}
              isLoading={loadingRooms}
              isInvalid={!!errors.roomId}
              errorMessage={errors.roomId?.message}
            >
              {rooms.map((room) => (
                <SelectItem key={room.id} textValue={`${room.name} (จุได้ ${room.capacity} คน)`}>
                  {room.name} (จุได้ {room.capacity} คน)
                </SelectItem>
              ))}
            </Select>

            {/* Native date/time inputs styled to match the form */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-sm text-foreground-600">วันที่</label>
                <input
                  type="date"
                  value={dateValue}
                  min={today}
                  onChange={(e) => setDateValue(e.target.value)}
                  className="w-full h-10 px-3 rounded-small border border-default-300 text-sm bg-white focus:outline-none focus:border-primary"
                />
                {errors.date && <p className="text-danger text-xs">{errors.date.message}</p>}
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm text-foreground-600">เวลาเริ่ม</label>
                <input
                  type="time"
                  value={startTimeValue}
                  onChange={(e) => setStartTimeValue(e.target.value)}
                  className="w-full h-10 px-3 rounded-small border border-default-300 text-sm bg-white focus:outline-none focus:border-primary"
                />
                {errors.startTime && <p className="text-danger text-xs">{errors.startTime.message}</p>}
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm text-foreground-600">เวลาสิ้นสุด</label>
                <input
                  type="time"
                  value={endTimeValue}
                  onChange={(e) => setEndTimeValue(e.target.value)}
                  className="w-full h-10 px-3 rounded-small border border-default-300 text-sm bg-white focus:outline-none focus:border-primary"
                />
                {errors.endTime && <p className="text-danger text-xs">{errors.endTime.message}</p>}
              </div>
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
              placeholder="จำนวนคน"
              variant="bordered"
              isInvalid={!!errors.attendeeCount}
              errorMessage={errors.attendeeCount?.message}
              radius="small"
            />

            <Textarea
              {...register("purpose")}
              label="วัตถุประสงค์ (ไม่บังคับ)"
              placeholder="รายละเอียดเพิ่มเติม..."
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
              ยืนยันการจอง
            </Button>
          </form>
        </div>

        <div className="md:col-span-1">
          {selectedRoom ? (
            <div className="bg-surface-sunken p-6 rounded-large border border-outline sticky top-24">
              <h3 className="font-bold text-lg mb-4 text-ink flex items-center gap-2">
                <Building2 size={20} className="text-primary-sky" />
                ข้อมูลห้อง
              </h3>
              <div className="space-y-4 text-sm text-ink">
                <div>
                  <p className="font-semibold text-muted mb-1">ชื่อห้อง</p>
                  <p className="font-medium">{selectedRoom.name}</p>
                </div>
                <div>
                  <p className="font-semibold text-muted mb-1">สถานที่</p>
                  <p className="flex items-center gap-1"><MapPin size={16} /> {selectedRoom.location} {selectedRoom.floor ? `ชั้น ${selectedRoom.floor}` : ""}</p>
                </div>
                <div>
                  <p className="font-semibold text-muted mb-1">ความจุ</p>
                  <p className="flex items-center gap-1"><Users size={16} /> รองรับ {selectedRoom.capacity} คน</p>
                </div>
                <div>
                  <p className="font-semibold text-muted mb-1">อุปกรณ์</p>
                  <ul className="list-disc pl-4 space-y-1">
                    {selectedRoom.equipment.map((eq: string, i: number) => (
                      <li key={i}>{eq}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-surface-sunken p-6 rounded-large border border-outline text-center text-muted sticky top-24">
              <CalendarDays size={48} className="mx-auto mb-4 opacity-50" />
              <p>เลือกห้องประชุมเพื่อดูรายละเอียด</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function NewBookingPage() {
  return (
    <Suspense fallback={<div>Loading form...</div>}>
      <BookingFormContent />
    </Suspense>
  );
}
