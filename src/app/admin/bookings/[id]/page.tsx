"use client";

import { useEffect, useState } from "react";
import { Button, Chip, Link, Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, useDisclosure, Textarea } from "@heroui/react";
import { CalendarDays, MapPin, Users, ArrowLeft, Clock, Check, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { format } from "date-fns";
import { th } from "date-fns/locale";

export default function AdminBookingDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  const fetchBooking = () => {
    setLoading(true);
    fetch(`/api/bookings/${params.id}`)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setBooking(data.data);
        } else {
          toast.error("ดึงข้อมูลไม่สำเร็จ");
          router.push("/admin/bookings");
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBooking();
  }, [params.id, router]);

  const handleUpdateStatus = async (status: string, reason?: string, onClose?: () => void) => {
    if (status === "REJECTED" && !reason) {
      toast.error("กรุณาระบุเหตุผลการปฏิเสธ");
      return;
    }

    setIsProcessing(true);
    try {
      const res = await fetch(`/api/bookings/${params.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, rejectionReason: reason }),
      });
      
      const data = await res.json();
      if (data.success) {
        toast.success(status === "APPROVED" ? "อนุมัติรายการจองเรียบร้อยแล้ว" : "ปฏิเสธรายการจองเรียบร้อยแล้ว");
        fetchBooking();
        if (onClose) onClose();
      } else {
        toast.error(data.message || "เกิดข้อผิดพลาด");
      }
    } catch (error) {
      toast.error("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setIsProcessing(false);
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-muted animate-pulse">กำลังโหลดข้อมูล...</div>;
  }

  if (!booking) return null;

  return (
    <div className="max-w-4xl w-full">
      <Button as={Link} href="/admin/bookings" variant="light" startContent={<ArrowLeft size={16} />} className="mb-6 -ml-4">
        กลับหน้ารายการจอง
      </Button>

      <div className="bg-white p-8 rounded-large border border-outline shadow-sm">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8 pb-6 border-b border-outline">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold">{booking.title}</h1>
              <Chip color={
                booking.status === "PENDING" ? "warning" : 
                booking.status === "APPROVED" ? "success" : 
                booking.status === "REJECTED" ? "danger" : 
                booking.status === "COMPLETED" ? "primary" : "default"
              } variant="flat">
                {booking.status === "PENDING" ? "รออนุมัติ" : 
                 booking.status === "APPROVED" ? "อนุมัติแล้ว" : 
                 booking.status === "REJECTED" ? "ถูกปฏิเสธ" : 
                 booking.status === "COMPLETED" ? "เสร็จสิ้น" : "ยกเลิก"}
              </Chip>
            </div>
            <p className="text-muted font-medium">รหัสการจอง: {booking.bookingCode}</p>
          </div>
          

          {booking.status === "APPROVED" && new Date(booking.endAt) < new Date() && (
            <div className="flex gap-3">
               <Button color="primary" variant="flat" radius="small" startContent={<Check size={16} />} onPress={() => handleUpdateStatus("COMPLETED")}>
                ทำเครื่องหมายว่าเสร็จสิ้น
              </Button>
            </div>
          )}
        </div>

        {booking.status === "REJECTED" && booking.rejectionReason && (
          <div className="mb-8 p-4 bg-danger-soft border border-danger-coral/20 rounded-medium text-danger-coral">
            <p className="font-semibold mb-1">เหตุผลที่ถูกปฏิเสธ:</p>
            <p>{booking.rejectionReason}</p>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-y-6 gap-x-12">
          <div>
            <h3 className="font-semibold text-muted mb-4 flex items-center gap-2">
              <Users size={18} />
              ข้อมูลผู้จอง
            </h3>
            <div className="space-y-4 text-ink mb-8">
              <div>
                <p className="text-sm text-muted mb-1">ชื่อผู้จอง</p>
                <p className="font-medium">{booking.user?.name}</p>
              </div>
              <div>
                <p className="text-sm text-muted mb-1">อีเมล</p>
                <p>{booking.user?.email}</p>
              </div>
              <div>
                <p className="text-sm text-muted mb-1">แผนก</p>
                <p>{booking.user?.department || "-"}</p>
              </div>
            </div>

            <h3 className="font-semibold text-muted mb-4 flex items-center gap-2">
              <CalendarDays size={18} />
              ข้อมูลการจอง
            </h3>
            <div className="space-y-4 text-ink">
              <div>
                <p className="text-sm text-muted mb-1">วันและเวลา</p>
                <p className="font-medium">
                  {format(new Date(booking.startAt), "d MMMM yyyy", { locale: th })}<br/>
                  {format(new Date(booking.startAt), "HH:mm")} - {format(new Date(booking.endAt), "HH:mm")} น.
                </p>
              </div>
              <div>
                <p className="text-sm text-muted mb-1">จำนวนผู้เข้าร่วม</p>
                <p className="font-medium flex items-center gap-2">
                  <Users size={16} className="text-muted" /> {booking.attendeeCount} คน
                </p>
              </div>
              <div>
                <p className="text-sm text-muted mb-1">วัตถุประสงค์</p>
                <p>{booking.purpose || "-"}</p>
              </div>
              <div>
                <p className="text-sm text-muted mb-1">หมายเหตุ</p>
                <p>{booking.note || "-"}</p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-muted mb-4 flex items-center gap-2">
              <MapPin size={18} />
              ข้อมูลห้องประชุม
            </h3>
            <div className="space-y-4 text-ink bg-surface-sunken p-4 rounded-medium border border-outline">
              <div>
                <p className="text-sm text-muted mb-1">ชื่อห้อง</p>
                <p className="font-bold text-lg">{booking.room?.name}</p>
              </div>
              <div>
                <p className="text-sm text-muted mb-1">สถานที่</p>
                <p>{booking.room?.location} {booking.room?.floor ? `ชั้น ${booking.room.floor}` : ""}</p>
              </div>
              <div>
                <p className="text-sm text-muted mb-1">อุปกรณ์ที่มี</p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {booking.room?.equipment?.map((eq: string, idx: number) => (
                    <Chip key={idx} size="sm" variant="flat" color="default" className="text-xs">
                      {eq}
                    </Chip>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-outline flex items-center gap-2 text-sm text-muted">
          <Clock size={16} />
          <span>ทำรายการเมื่อ: {format(new Date(booking.createdAt), "d MMM yyyy HH:mm", { locale: th })}</span>
        </div>
      </div>


    </div>
  );
}
