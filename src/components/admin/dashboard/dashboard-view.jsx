"use client";

import Link from "next/link";
import { AlertTriangle, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminDashboard } from "@/hooks/queries/use-admin";
import { CarFamilySalesWidget } from "./car-family-sales-widget";
import { KpiCards } from "./kpi-cards";
import { LowStockWidget } from "./low-stock-widget";
import { UrgentOrdersTable } from "./urgent-orders-table";

export function DashboardView() {
  const { data, isLoading } = useAdminDashboard();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 w-full rounded-xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="lg:col-span-2 h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4">
        <div className="flex items-start sm:items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
          <div className="text-sm leading-relaxed text-amber-950">
            <span className="font-black">بروزرسانی سریع نرخ قطعات: </span>
            <span>
              در صورت تغییر لیست قیمت شرکتی (امیرنیا، ایساکو، عظام) می‌توانید مستقیماً همه قیمت‌ها و موجودی انبار را یکجا ویرایش کنید.
            </span>
          </div>
        </div>
        <Button
          asChild
          className="h-10 bg-slate-900 hover:bg-slate-800 text-white gap-2 shrink-0 text-sm font-bold"
        >
          <Link href="/admin/quick-pricing">
            <Zap className="h-4 w-4 text-orange-400" />
            <span>ورود به میز قیمت‌گذاری سریع</span>
          </Link>
        </Button>
      </div>

      <KpiCards kpis={data?.kpis} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2">
          <UrgentOrdersTable orders={data?.urgentOrders || []} />
        </div>
        <div className="space-y-6">
          <LowStockWidget products={data?.lowStockProducts || []} />
          <CarFamilySalesWidget families={data?.salesByCarFamily || []} />
        </div>
      </div>
    </div>
  );
}
