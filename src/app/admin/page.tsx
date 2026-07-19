"use client";

import { useEffect, useState } from "react";
import { Card, CardBody } from "@heroui/react";
import { Building2, CalendarDays, Clock, Users } from "lucide-react";
import { toast } from "sonner";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function AdminDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/summary")
      .then((res) => res.json())
      .then((result) => {
        if (result.success) {
          setData(result.data);
        } else {
          toast.error("ดึงข้อมูลสรุปไม่สำเร็จ");
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING": return "#FBBF24"; // warning-sun
      case "APPROVED": return "#22C55E"; // success-leaf
      case "REJECTED": return "#F87171"; // danger-coral
      case "CANCELLED": return "#94A3B8"; // slate-400
      case "COMPLETED": return "#3B82F6"; // primary-sky
      default: return "#CBD5E1";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "PENDING": return "รออนุมัติ";
      case "APPROVED": return "อนุมัติแล้ว";
      case "REJECTED": return "ถูกปฏิเสธ";
      case "CANCELLED": return "ยกเลิก";
      case "COMPLETED": return "เสร็จสิ้น";
      default: return status;
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-muted animate-pulse">กำลังโหลดข้อมูล...</div>;
  }

  if (!data) return null;

  return (
    <div className="max-w-7xl mx-auto w-full">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">แดชบอร์ดผู้ดูแลระบบ</h1>
        <p className="text-muted mt-1">ภาพรวมการใช้งานระบบจองห้องประชุม</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="border border-outline shadow-sm">
          <CardBody className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-sky-soft text-primary-sky rounded-xl shrink-0">
                <Building2 size={24} />
              </div>
              <div className="min-w-0">
                <p className="text-sm text-muted font-medium whitespace-nowrap truncate">ห้องประชุมทั้งหมด</p>
                <div className="flex items-baseline gap-2">
                  <h3 className="text-2xl font-bold">{data.totalRooms}</h3>
                  <span className="text-sm text-success-leaf font-medium whitespace-nowrap truncate">(เปิดใช้งาน {data.activeRooms})</span>
                </div>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card className="border border-outline shadow-sm">
          <CardBody className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-success-soft text-success-leaf rounded-xl shrink-0">
                <CalendarDays size={24} />
              </div>
              <div className="min-w-0">
                <p className="text-sm text-muted font-medium whitespace-nowrap truncate">การจองวันนี้</p>
                <h3 className="text-2xl font-bold">{data.bookingsToday}</h3>
              </div>
            </div>
          </CardBody>
        </Card>



        <Card className="border border-outline shadow-sm">
          <CardBody className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-accent-berry/20 text-accent-berry rounded-xl shrink-0">
                <Users size={24} />
              </div>
              <div className="min-w-0">
                <p className="text-sm text-muted font-medium whitespace-nowrap truncate">ชั่วโมงใช้งานรวม</p>
                <h3 className="text-2xl font-bold">{data.totalUsageHours} ชม.</h3>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <Card className="border border-outline shadow-sm">
          <CardBody className="p-6">
            <h3 className="text-lg font-bold mb-6">สถิติการจองย้อนหลัง 7 วัน</h3>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#475569'}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#475569'}} />
                  <Tooltip 
                    cursor={{fill: '#F1F5F9'}} 
                    contentStyle={{borderRadius: '8px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                  />
                  <Bar dataKey="bookings" name="จำนวนการจอง" fill="#3B82F6" radius={[4, 4, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>


      </div>

      <div className="mt-6">
        <Card className="border border-outline shadow-sm bg-primary-sky/5 border-primary-sky/20">
          <CardBody className="p-6 flex flex-row items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-white text-primary-sky rounded-xl shadow-sm">
                <Building2 size={24} />
              </div>
              <div>
                <p className="text-sm text-primary-hover font-medium">ห้องที่ถูกจองมากที่สุด</p>
                <h3 className="text-xl font-bold text-ink">{data.mostBookedRoom}</h3>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
