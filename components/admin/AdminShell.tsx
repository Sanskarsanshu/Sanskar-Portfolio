"use client";

import { usePathname } from "next/navigation";
import AdminSidebar from "@/components/admin/AdminSidebar";
import SeasonPicker from "@/components/SeasonPicker";

/**
 * Renders the main `/admin` dashboard full-bleed (Corbel shell owns its own
 * floating dock, top bar, palette & theme controls), while preserving the
 * existing two-level AdminSidebar on `/admin/*` content sub-editors.
 */
export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isDashboardRoot = pathname === "/admin" || pathname === "/admin/";

  if (isDashboardRoot) {
    return <div className="min-h-screen w-full relative z-20">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-transparent text-ice-50 font-mono flex relative">
      <div className="absolute top-6 right-6 md:top-10 md:right-10 z-50">
        <SeasonPicker />
      </div>
      <AdminSidebar />
      <div className="flex-1 overflow-y-auto z-10">{children}</div>
    </div>
  );
}
