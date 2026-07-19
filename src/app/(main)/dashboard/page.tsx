"use client";

import { useEffect, useState } from "react";
import { Card, CardBody, Button, Link } from "@heroui/react";
import { CalendarDays, Clock, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { th } from "date-fns/locale";

export default function DashboardPage() {
  const [stats, setStats] = useState({ total: 0, upcomingCount: 0 });
  const [upcoming, setUpcoming] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [statsRes, upcomingRes] = await Promise.all([
          fetch("/api/bookings?limit=1000"), // Get all to calculate stats (simplification for now)
          fetch("/api/bookings?status=APPROVED&limit=5")
        ]);
        
        const statsData = await statsRes.json();
        const upcomingData = await upcomingRes.json();

        if (statsData.success) {
          const all = statsData.data;
          setStats({
            total: all.length,
            upcomingCount: all.filter((b: any) => new Date(b.startAt) > new Date() && (b.status === "APPROVED" || b.status === "PENDING")).length,
          });
        }
        
        if (upcomingData.success) {
          // Filter to only future approved bookings
          const future = upcomingData.data.filter((b: any) => new Date(b.startAt) > new Date());
          setUpcoming(future.slice(0, 3)); // top 3
        }
      } catch (error) {
        toast.error("เกิดข้อผิดพลาดในการโหลดข้อมูลแดชบอร์ด");
      } finally {
        setLoading(false);
      }
    };
    
    fetchDashboardData();
  }, []);

  return (
    <div className="max-w-7xl mx-auto w-full p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold">แดชบอร์ดของคุณ</h1>
          <p className="text-muted mt-1">ยินดีต้อนรับกลับมา จัดการการประชุมของคุณได้ที่นี่</p>
        </div>
        <Button as={Link} href="/rooms" color="primary" size="lg" radius="medium" startContent={<CalendarDays size={20} />}>
          จองห้องประชุมใหม่
        </Button>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-10">
        <Card className="border border-outline shadow-sm bg-success-soft">
          <CardBody className="flex flex-row items-center gap-4 p-6">
            <div className="p-4 bg-white text-success-leaf rounded-2xl">
              <CheckCircle2 size={32} />
            </div>
            <div>
              <p className="text-muted font-medium">การจองทั้งหมด</p>
              <h2 className="text-3xl font-bold text-success-leaf">{loading ? "-" : stats.total} รายการ</h2>
            </div>
          </CardBody>
        </Card>
        
        <Card className="border border-outline shadow-sm bg-primary-soft">
          <CardBody className="flex flex-row items-center gap-4 p-6">
            <div className="p-4 bg-white text-primary rounded-2xl">
              <Clock size={32} />
            </div>
            <div>
              <p className="text-muted font-medium">การจองที่กำลังจะมาถึง</p>
              <h2 className="text-3xl font-bold text-primary">{loading ? "-" : stats.upcomingCount} รายการ</h2>
            </div>
          </CardBody>
        </Card>
      </div>

      <div>
        <h2 className="text-xl font-bold mb-4">การประชุมที่กำลังจะมาถึง</h2>
        {loading ? (
          <div className="space-y-4">
            {[1, 2].map(i => <Card key={i} className="h-24 animate-pulse bg-default-100" />)}
          </div>
        ) : upcoming.length === 0 ? (
          <Card className="border border-outline border-dashed shadow-sm bg-surface-sunken">
            <CardBody className="text-center py-12 flex flex-col items-center">
              <AlertCircle size={40} className="text-muted mb-3" />
              <h3 className="text-lg font-semibold text-ink">ไม่มีการประชุมที่กำลังจะมาถึง</h3>
              <p className="text-muted mt-1">เริ่มต้นด้วยการจองห้องประชุมใหม่</p>
              <Button as={Link} href="/rooms" color="primary" variant="flat" className="mt-4" radius="medium">
                จองห้องประชุม
              </Button>
            </CardBody>
          </Card>
        ) : (
          <div className="space-y-4">
            {upcoming.map((booking) => (
              <Card key={booking.id} className="border border-outline shadow-sm hover:shadow-md transition-all">
                <CardBody className="flex flex-col sm:flex-row gap-4 p-5 items-start sm:items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-ink">{booking.title}</h3>
                    <div className="flex items-center gap-3 mt-2 text-sm text-muted">
                      <span className="flex items-center gap-1 font-medium text-primary-sky bg-sky-soft px-2 py-1 rounded-md">
                        {booking.room.name}
                      </span>
                      <span>
                        {format(new Date(booking.startAt), "d MMM yyyy HH:mm", { locale: th })} - {format(new Date(booking.endAt), "HH:mm", { locale: th })}
                      </span>
                    </div>
                  </div>
                  <Button as={Link} href={`/bookings/${booking.id}`} variant="bordered" radius="small">
                    ดูรายละเอียด
                  </Button>
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
