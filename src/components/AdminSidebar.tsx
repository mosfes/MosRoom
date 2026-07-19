"use client";

import { Link, Tooltip } from "@heroui/react";
import { LayoutDashboard, LogOut, CalendarDays, Users, FileText, Settings, Building2, ChevronLeft, ChevronRight } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";

export default function AdminSidebar({
  isCollapsed = false,
  setIsCollapsed = () => {},
}: {
  isCollapsed?: boolean;
  setIsCollapsed?: (v: boolean) => void;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const menuItems = [
    { name: "แดชบอร์ด", href: "/admin", icon: LayoutDashboard },
    { name: "จัดการห้องประชุม", href: "/admin/rooms", icon: Building2 },
    { name: "รายการจอง", href: "/admin/bookings", icon: CalendarDays },
    { name: "ผู้ใช้งาน", href: "/admin/users", icon: Users },
  ];

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      toast.success("ออกจากระบบสำเร็จ");
    } catch (error) {
      toast.error("เกิดข้อผิดพลาด");
    }
  };

  return (
    <aside className={`${isCollapsed ? "w-20" : "w-64"} bg-white border-r border-outline min-h-screen flex flex-col fixed left-0 top-0 bottom-0 z-10 transition-all duration-300`}>
      <div className={`p-6 flex items-center justify-between`}>
        <Link href="/" className={`flex items-center gap-2 cursor-pointer ${isCollapsed ? "justify-center w-full" : ""}`}>
          <div className="p-1.5 bg-primary-sky rounded-xl text-white shrink-0">
            <CalendarDays size={24} />
          </div>
          {!isCollapsed && <p className="font-bold text-ink text-xl whitespace-nowrap">MosRoom Admin</p>}
        </Link>
      </div>

      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute -right-3 top-8 bg-white border border-outline rounded-full p-1 text-muted hover:text-ink shadow-sm z-20"
      >
        {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
      </button>

      <nav className={`flex-1 ${isCollapsed ? "px-3" : "px-4"} flex flex-col gap-2 mt-4`}>
        {menuItems.map((item) => {
          const isActive = pathname === item.href;
          const linkContent = (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center ${isCollapsed ? "justify-center px-0" : "gap-3 px-4"} py-3 rounded-medium transition-colors w-full ${
                isActive
                  ? "bg-sky-soft text-primary-hover font-semibold"
                  : "text-muted hover:bg-surface-sunken hover:text-ink"
              }`}
            >
              <item.icon size={20} className="shrink-0" />
              {!isCollapsed && <span className="whitespace-nowrap">{item.name}</span>}
            </Link>
          );

          if (isCollapsed) {
            return (
              <Tooltip key={item.href} content={item.name} placement="right">
                <div className="w-full flex">{linkContent}</div>
              </Tooltip>
            );
          }
          return linkContent;
        })}
      </nav>

      <div className={`p-4 border-t border-outline ${isCollapsed ? "px-3" : ""}`}>
        <button
          onClick={handleLogout}
          className={`w-full flex items-center ${isCollapsed ? "justify-center px-0" : "gap-3 px-4"} py-3 text-danger-coral hover:bg-danger-soft rounded-medium transition-colors`}
        >
          <LogOut size={20} className="shrink-0" />
          {!isCollapsed && <span className="whitespace-nowrap">ออกจากระบบ</span>}
        </button>
      </div>
    </aside>
  );
}
