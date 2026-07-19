"use client";

import { useEffect, useState } from "react";
import { Button, Chip, Input, Select, SelectItem, Table, TableBody, TableCell, TableColumn, TableHeader, TableRow, Tooltip, Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, useDisclosure, Textarea } from "@heroui/react";
import { Search, Edit, CalendarDays, MapPin, Users, Check, X, Clock } from "lucide-react";
import { format } from "date-fns";
import { th } from "date-fns/locale";
import { toast } from "sonner";

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const {isOpen, onOpen, onOpenChange} = useDisclosure();
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const handleUpdateStatus = async (statusToUpdate: string, onClose?: () => void) => {
    setIsProcessing(true);
    try {
      const res = await fetch(`/api/bookings/${selectedBooking.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: statusToUpdate }),
      });
      
      const data = await res.json();
      if (data.success) {
        toast.success("อัปเดตสถานะเรียบร้อยแล้ว");
        fetchBookings();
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

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const statusQuery = status !== "all" ? `&status=${status}` : "";
      const res = await fetch(`/api/bookings?search=${encodeURIComponent(search)}${statusQuery}&limit=200`);
      const data = await res.json();
      if (data.success) {
        setBookings(data.data);
      } else {
        toast.error("ดึงข้อมูลการจองไม่สำเร็จ");
      }
    } catch (error) {
      toast.error("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [search, status]);

  const getStatusColor = (booking: any) => {
    if (booking.status === "APPROVED") {
      const now = new Date();
      const start = new Date(booking.startAt);
      const end = new Date(booking.endAt);
      if (now < start) return "warning";
      if (now >= start && now <= end) return "success";
      return "default";
    }
    switch (booking.status) {
      case "PENDING": return "warning";
      case "REJECTED": return "danger";
      case "CANCELLED": return "danger";
      case "COMPLETED": return "primary";
      default: return "default";
    }
  };

  const getStatusLabel = (booking: any) => {
    if (booking.status === "APPROVED") {
      const now = new Date();
      const start = new Date(booking.startAt);
      const end = new Date(booking.endAt);
      if (now < start) return "ยังไม่เริ่ม";
      if (now >= start && now <= end) return "เริ่มแล้ว";
      return "เสร็จสิ้น";
    }
    switch (booking.status) {
      case "PENDING": return "รออนุมัติ";
      case "APPROVED": return "อนุมัติแล้ว";
      case "REJECTED": return "ถูกปฏิเสธ";
      case "CANCELLED": return "ยกเลิก";
      case "COMPLETED": return "เสร็จสิ้น";
      default: return booking.status;
    }
  };

  return (
    <div className="w-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold">จัดการการจอง</h1>
          <p className="text-muted mt-1">ดูและจัดการรายการจองทั้งหมดในระบบ</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6 bg-white p-4 rounded-large border border-outline shadow-sm">
        <Input
          placeholder="ค้นหารหัสการจอง หรือ หัวข้อ..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          startContent={<Search className="text-default-400" size={20} />}
          className="flex-1"
          variant="bordered"
          radius="small"
        />
        <Select
          placeholder="สถานะทั้งหมด"
          className="w-full sm:w-48"
          variant="bordered"
          radius="small"
          selectedKeys={[status]}
          onChange={(e) => setStatus(e.target.value)}
        >
          <SelectItem key="all" value="all">ทั้งหมด</SelectItem>
          <SelectItem key="APPROVED" value="APPROVED">อนุมัติแล้ว</SelectItem>
          <SelectItem key="CANCELLED" value="CANCELLED">ยกเลิก</SelectItem>
          <SelectItem key="COMPLETED" value="COMPLETED">เสร็จสิ้น</SelectItem>
        </Select>
      </div>

      <div className="bg-white rounded-large border border-outline shadow-sm overflow-x-auto">
        <Table aria-label="รายการจองห้องประชุม" removeWrapper>
          <TableHeader>
            <TableColumn>รหัส / ผู้จอง</TableColumn>
            <TableColumn>หัวข้อ / ห้องประชุม</TableColumn>
            <TableColumn>วันและเวลา</TableColumn>
            <TableColumn>สถานะ</TableColumn>
            <TableColumn align="center">จัดการ</TableColumn>
          </TableHeader>
          <TableBody 
            emptyContent={loading ? "กำลังโหลดข้อมูล..." : "ไม่พบรายการจอง"}
            items={bookings}
            isLoading={loading}
          >
            {(item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <div className="flex flex-col">
                    <p className="font-bold text-ink">{item.bookingCode}</p>
                    <p className="text-sm text-muted">{item.user?.name}</p>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col">
                    <p className="font-bold text-ink truncate max-w-[200px]">{item.title}</p>
                    <p className="text-sm text-muted">{item.room?.name}</p>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col">
                    <p className="text-ink font-medium">{format(new Date(item.startAt), "d MMM yyyy", { locale: th })}</p>
                    <p className="text-sm text-muted">
                      {format(new Date(item.startAt), "HH:mm")} - {format(new Date(item.endAt), "HH:mm")}
                    </p>
                  </div>
                </TableCell>
                <TableCell>
                  <Chip color={getStatusColor(item) as any} variant="flat" size="sm">
                    {getStatusLabel(item)}
                  </Chip>
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-center gap-2">
                    <Tooltip content="จัดการ">
                      <Button 
                        isIconOnly 
                        size="sm" 
                        variant="light" 
                        onPress={() => {
                          setSelectedBooking(item);
                          onOpen();
                        }}
                      >
                        <Edit size={18} className="text-muted" />
                      </Button>
                    </Tooltip>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Modal isOpen={isOpen} onOpenChange={onOpenChange} size="3xl" scrollBehavior="inside">
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader className="flex flex-col gap-1">
                รายละเอียดการจอง: {selectedBooking?.bookingCode}
              </ModalHeader>
              <ModalBody>
                {selectedBooking && (
                  <div className="flex flex-col gap-6">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-outline">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <h2 className="text-xl font-bold">{selectedBooking.title}</h2>
                          <Chip color={getStatusColor(selectedBooking) as any} variant="flat" size="sm">
                            {getStatusLabel(selectedBooking)}
                          </Chip>
                        </div>
                      </div>
                    </div>

                    {selectedBooking.status === "REJECTED" && selectedBooking.rejectionReason && (
                      <div className="p-4 bg-danger-soft border border-danger-coral/20 rounded-medium text-danger-coral">
                        <p className="font-semibold mb-1">เหตุผลที่ถูกปฏิเสธ:</p>
                        <p>{selectedBooking.rejectionReason}</p>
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
                            <p className="font-medium">{selectedBooking.user?.name}</p>
                          </div>
                          <div>
                            <p className="text-sm text-muted mb-1">อีเมล</p>
                            <p>{selectedBooking.user?.email}</p>
                          </div>
                          <div>
                            <p className="text-sm text-muted mb-1">แผนก</p>
                            <p>{selectedBooking.user?.department || "-"}</p>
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
                              {format(new Date(selectedBooking.startAt), "d MMMM yyyy", { locale: th })}<br/>
                              {format(new Date(selectedBooking.startAt), "HH:mm")} - {format(new Date(selectedBooking.endAt), "HH:mm")} น.
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-muted mb-1">จำนวนผู้เข้าร่วม</p>
                            <p className="font-medium flex items-center gap-2">
                              <Users size={16} className="text-muted" /> {selectedBooking.attendeeCount} คน
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-muted mb-1">วัตถุประสงค์</p>
                            <p>{selectedBooking.purpose || "-"}</p>
                          </div>
                          <div>
                            <p className="text-sm text-muted mb-1">หมายเหตุ</p>
                            <p>{selectedBooking.note || "-"}</p>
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
                            <p className="font-bold text-lg">{selectedBooking.room?.name}</p>
                          </div>
                          <div>
                            <p className="text-sm text-muted mb-1">สถานที่</p>
                            <p>{selectedBooking.room?.location} {selectedBooking.room?.floor ? `ชั้น ${selectedBooking.room.floor}` : ""}</p>
                          </div>
                          <div>
                            <p className="text-sm text-muted mb-1">อุปกรณ์ที่มี</p>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {selectedBooking.room?.equipment?.map((eq: string, idx: number) => (
                                <Chip key={idx} size="sm" variant="flat" color="default" className="text-xs">
                                  {eq}
                                </Chip>
                              ))}
                            </div>
                          </div>
                        </div>
                        
                        {selectedBooking.status === "APPROVED" && new Date(selectedBooking.endAt) < new Date() && (
                          <div className="mt-8">
                            <Button 
                              color="primary" 
                              variant="flat" 
                              className="w-full"
                              startContent={<Check size={18} />}
                              isLoading={isProcessing}
                              onPress={() => handleUpdateStatus("COMPLETED", onClose)}
                            >
                              ทำเครื่องหมายว่าเสร็จสิ้น
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </ModalBody>
              <ModalFooter>
                <Button color="danger" variant="light" onPress={onClose}>
                  ปิด
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </div>
  );
}
