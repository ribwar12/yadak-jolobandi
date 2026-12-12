"use client";

import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Images,
  PackagePlus,
  ShoppingBag,
  Warehouse,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminDashboard } from "@/hooks/queries/use-admin";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { formatPersianDate } from "@/lib/order-status";
import { useAuthStore } from "@/store/use-auth-store";
import { ActionInboxWidget } from "./action-inbox-widget";
import { InsightsTabsWidget } from "./insights-tabs-widget";
import { KpiCards } from "./kpi-cards";
import { SalesTrendWidget } from "./sales-trend-widget";
import { UrgentOrdersTable } from "./urgent-orders-table";

export function DashboardView() {
  const user = useAuthStore((s) => s.user);
  const { data, isLoading } = useAdminDashboard();

  const quickActions = [
    {
      href: "/admin/inventory",
      label: "مدیریت انبار",
      icon: Warehouse,
      permission: "pricing:manage",
      primary: true,
    },
    {
      href: "/admin/products",
      label: "افزودن محصول",
      icon: PackagePlus,
      permission: "products:manage",
    },
    {
      href: "/admin/orders",
      label: "سفارش‌ها",
      icon: ShoppingBag,
      permission: "orders:manage",
    },
    {
      href: "/admin/media",
      label: "کتابخانه رسانه",
      icon: Images,
      permission: "media:manage",
    },
  ].filter((action) => hasAdminPermission(user, action.permission));

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-16 w-full rounded-xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <Skeleton className="xl:col-span-8 h-80 rounded-xl" />
          <Skeleton className="xl:col-span-4 h-80 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <Skeleton className="xl:col-span-8 h-96 rounded-xl" />
          <Skeleton className="xl:col-span-4 h-96 rounded-xl" />
        </div>
      </div>
    );
  }

  const isVolatile = Boolean(data?.kpis?.priceUpdateMode);
  const todayLabel = formatPersianDate(new Date().toISOString(), false);

  return (
    <div className="space-y-5">
      {/* ردیف اول: خلاصه وضعیت و میانبرهای عملیات سریع */}
      <Card className="bg-white p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <p className="text-sm sm:text-base font-black text-slate-900">
                خوش آمدید، {user?.fullName || "مدیر محترم"}
              </p>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                امروز {todayLabel} • نمای کلی فروش، انبار و سفارش‌های فروشگاه
              </p>
            </div>

            {isVolatile ? (
              <Badge variant="warning" className="gap-1.5 py-1 px-2.5 text-xs">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>حالت نوسان بازار فعال</span>
              </Badge>
            ) : (
              <Badge variant="success" className="gap-1.5 py-1 px-2.5 text-xs">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>ثبت سفارش آنلاین فعال</span>
              </Badge>
            )}
          </div>

          {quickActions.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <Button
                    key={action.href}
                    asChild
                    size="sm"
                    variant={action.primary ? "default" : "outline"}
                    className={
                      action.primary
                        ? "h-9 bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold gap-1.5"
                        : "h-9 text-xs sm:text-sm font-bold gap-1.5 bg-white"
                    }
                  >
                    <Link href={action.href}>
                      <Icon
                        className={
                          action.primary
                            ? "h-4 w-4 text-orange-400"
                            : "h-4 w-4 text-accent"
                        }
                      />
                      <span>{action.label}</span>
                    </Link>
                  </Button>
                );
              })}
            </div>
          )}
        </div>
      </Card>

      {/* ردیف دوم: شاخص‌های کلیدی کلیک‌پذیر */}
      <KpiCards kpis={data?.kpis} />

      {/* ردیف سوم: نمودار روند فروش + صندوق کارهای فوری */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-8">
          <SalesTrendWidget salesTrend={data?.salesTrend} />
        </div>
        <div className="xl:col-span-4">
          <ActionInboxWidget kpis={data?.kpis} />
        </div>
      </div>

      {/* ردیف چهارم: سفارش‌های نیازمند بررسی + کارت تب‌دار کسری انبار / خودروها / لاگ‌ها */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-8">
          <UrgentOrdersTable orders={data?.urgentOrders || []} />
        </div>
        <div className="xl:col-span-4">
          <InsightsTabsWidget
            lowStockProducts={data?.lowStockProducts || []}
            salesByCarFamily={data?.salesByCarFamily || []}
            recentAuditLogs={data?.recentAuditLogs || []}
          />
        </div>
      </div>
    </div>
  );
}
