"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Menu,
  PanelRightClose,
  PanelRightOpen,
  RefreshCw,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSiteSettings } from "@/hooks/queries/use-settings";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { toInternalAdminPath } from "@/lib/admin-routes";
import { queryKeys } from "@/lib/query-keys";
import { useAuthStore } from "@/store/use-auth-store";
import { ADMIN_NAV_ITEMS } from "./admin-sidebar";
import { VolatilitySwitch } from "./volatility-switch";

export function AdminTopbar({
  onOpenMobileMenu,
  desktopSidebarOpen = true,
  onToggleDesktopSidebar = undefined,
}) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const { data: settings } = useSiteSettings();
  const canManageSettings = hasAdminPermission(user, "settings:manage");

  const normalizedPath = toInternalAdminPath(pathname);
  const currentNav =
    ADMIN_NAV_ITEMS.find((item) =>
      item.exact ? normalizedPath === item.href : normalizedPath?.startsWith(item.href)
    ) || ADMIN_NAV_ITEMS[0];

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.settings });
    toast.success("اطلاعات پنل بروزرسانی شد");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="flex h-16 sm:h-[70px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-7">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onOpenMobileMenu}
            className="lg:hidden shrink-0"
            aria-label="باز کردن منوی مدیریت"
          >
            <Menu className="h-5 w-5" />
          </Button>
          {onToggleDesktopSidebar && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={onToggleDesktopSidebar}
              className="hidden lg:inline-flex shrink-0 text-slate-700"
              aria-label={desktopSidebarOpen ? "بستن منوی کناری" : "باز کردن منوی کناری"}
              title={desktopSidebarOpen ? "بستن منو" : "باز کردن منو"}
            >
              {desktopSidebarOpen ? (
                <PanelRightClose className="h-5 w-5" />
              ) : (
                <PanelRightOpen className="h-5 w-5" />
              )}
            </Button>
          )}
          <div className="min-w-0">
            <h1 className="truncate text-lg sm:text-xl font-bold text-slate-900">
              {currentNav.label}
            </h1>
            <p className="hidden sm:block text-xs font-normal text-slate-500 mt-0.5">
              کنترل مرکزی قطعات جلوبندی، تعرفه‌ها و سفارش‌های مشتریان
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {canManageSettings ? (
            <VolatilitySwitch />
          ) : (
            settings?.priceUpdateMode && (
              <Badge variant="warning" className="gap-1.5 py-1.5 px-3 text-xs">
                <AlertTriangle className="h-4 w-4" />
                <span>حالت نوسان بازار فعال است</span>
              </Badge>
            )
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            className="h-9 gap-1.5 text-sm font-medium text-slate-700"
            title="بروزرسانی داده‌ها"
          >
            <RefreshCw className="h-4 w-4" />
            <span className="hidden sm:inline">بروزرسانی</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
