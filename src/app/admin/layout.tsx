"use client";

import AdminSidebar from "@/components/AdminSidebar";
import { useState } from "react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-surface-sunken">
      <AdminSidebar isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} />
      <main className={`${isCollapsed ? "pl-20" : "pl-64"} flex flex-col min-h-screen transition-all duration-300`}>
        <div className="flex-1 p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
