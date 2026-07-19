"use client";

import { useEffect, useState } from "react";
import { Button, Card, CardBody, CardFooter, CardHeader, Chip, Input, Link, Tabs, Tab } from "@heroui/react";
import { Search, MapPin, Users, Monitor, Building2, LayoutGrid, CalendarClock } from "lucide-react";
import { toast } from "sonner";
import RoomTimeline from "@/components/RoomTimeline";

interface Room {
  id: string;
  name: string;
  description: string | null;
  location: string;
  floor: string | null;
  capacity: number;
  equipment: string[];
  status: "ACTIVE" | "MAINTENANCE" | "INACTIVE";
}

export default function RoomsPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [user, setUser] = useState<any>(null);
  const [viewMode, setViewMode] = useState<string>("timeline");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setUser(data.data);
        }
      })
      .catch(() => {});
  }, []);

  const fetchRooms = async () => {
    setLoading(true);
    try {
      const url = `/api/rooms?status=ACTIVE&search=${encodeURIComponent(search)}&limit=50`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setRooms(data.data);
      } else {
        toast.error("ดึงข้อมูลห้องประชุมไม่สำเร็จ");
      }
    } catch {
      toast.error("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (viewMode === "cards") {
      fetchRooms();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, viewMode]);

  return (
    <div className="max-w-7xl mx-auto w-full p-6">
      <div className="mb-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
          <h1 className="text-3xl font-bold">ห้องประชุมทั้งหมด</h1>
          <Tabs
            selectedKey={viewMode}
            onSelectionChange={(key) => setViewMode(key as string)}
            variant="bordered"
            size="sm"
            radius="full"
            classNames={{
              tabList: "border-outline bg-surface",
              cursor: "bg-primary-sky",
              tabContent: "group-data-[selected=true]:text-white",
            }}
          >
            <Tab
              key="timeline"
              title={
                <div className="flex items-center gap-1.5">
                  <CalendarClock size={14} />
                  <span>ตารางเวลา</span>
                </div>
              }
            />
            <Tab
              key="cards"
              title={
                <div className="flex items-center gap-1.5">
                  <LayoutGrid size={14} />
                  <span>แสดงแบบการ์ด</span>
                </div>
              }
            />
          </Tabs>
        </div>
        <div className="w-full sm:max-w-md">
          <Input
            placeholder="ค้นหาชื่อห้อง หรือ สถานที่..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            startContent={<Search className="text-default-400" size={20} />}
            variant="bordered"
            radius="small"
          />
        </div>
      </div>

      {viewMode === "timeline" ? (
        <RoomTimeline user={user} search={search} />
      ) : (
        <>

          {loading ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Card key={i} className="h-64 animate-pulse bg-default-100" />
              ))}
            </div>
          ) : rooms.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-large border border-outline">
              <Building2 size={48} className="mx-auto text-default-300 mb-4" />
              <h2 className="text-xl font-semibold mb-2">ไม่พบห้องประชุม</h2>
              <p className="text-muted">ลองค้นหาด้วยคำอื่น หรือติดต่อผู้ดูแลระบบ</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {rooms.map((room) => (
                <Card key={room.id} className="border border-outline shadow-sm hover:shadow-md transition-shadow">
                  <CardHeader className="flex gap-3 px-6 pt-6">
                    <div className="p-3 bg-sky-soft text-primary-sky rounded-xl">
                      <Building2 size={24} />
                    </div>
                    <div className="flex flex-col">
                      <p className="text-lg font-bold">{room.name}</p>
                      <p className="text-sm text-muted">{room.description || "ไม่มีคำอธิบาย"}</p>
                    </div>
                  </CardHeader>
                  <CardBody className="px-6 py-4 gap-4">
                    <div className="grid grid-cols-2 gap-y-3 gap-x-2 text-sm text-ink">
                      <div className="flex items-center gap-2">
                        <MapPin size={16} className="text-muted" />
                        <span className="truncate">{room.location} {room.floor ? `ชั้น ${room.floor}` : ""}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users size={16} className="text-muted" />
                        <span>รองรับ {room.capacity} คน</span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 mt-2">
                      <div className="flex items-center gap-2 text-sm">
                        <Monitor size={16} className="text-muted" />
                        <span className="font-semibold text-muted">อุปกรณ์ที่มี:</span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {room.equipment.map((eq, idx) => (
                          <Chip key={idx} size="sm" variant="flat" color="default" className="text-xs">
                            {eq}
                          </Chip>
                        ))}
                      </div>
                    </div>
                  </CardBody>
                  <CardFooter className="px-6 pb-6 pt-0 mt-2">
                    {user ? (
                      <Button 
                        as={Link} 
                        href={`/bookings/new?roomId=${room.id}`}
                        color="primary" 
                        fullWidth 
                        radius="medium"
                        className="font-medium"
                      >
                        จองห้องนี้
                      </Button>
                    ) : (
                      <Button 
                        as={Link} 
                        href={`/login?callbackUrl=/bookings/new?roomId=${room.id}`}
                        color="primary" 
                        fullWidth 
                        radius="medium"
                        className="font-medium"
                      >
                        เข้าสู่ระบบเพื่อจอง
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
