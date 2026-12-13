"use client";

import { useEffect, useState } from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { AdminSidebar } from "./admin-sidebar";
import { AdminTopbar } from "./admin-topbar";

const SIDEBAR_STORAGE_KEY = "yadak_admin_sidebar_open";

export function AdminShell({ children }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === "false") {
        setDesktopSidebarOpen(false);
      }
    } catch {
      // Ignore storage access failures
    }
  }, []);

  const setDesktopOpen = (nextValue) => {
    setDesktopSidebarOpen(nextValue);
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(nextValue));
    } catch {
      // Ignore storage access failures
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside
        aria-hidden={!desktopSidebarOpen}
        className={cn(
          "hidden lg:block shrink-0 bg-slate-900 sticky top-0 h-screen overflow-hidden transition-[width] duration-200 ease-in-out",
          desktopSidebarOpen ? "w-72 border-l border-slate-800" : "w-0 border-l-0"
        )}
      >
        <div className="w-72 h-full">
          <AdminSidebar onCloseDesktop={() => setDesktopOpen(false)} />
        </div>
      </aside>

      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="right" className="w-72 p-0 bg-slate-900 border-l-slate-800">
          <SheetTitle className="sr-only">منوی پنل مدیریت</SheetTitle>
          <AdminSidebar onNavigate={() => setMobileMenuOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex-1 min-w-0 flex flex-col">
        <AdminTopbar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          desktopSidebarOpen={desktopSidebarOpen}
          onToggleDesktopSidebar={() => setDesktopOpen(!desktopSidebarOpen)}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
