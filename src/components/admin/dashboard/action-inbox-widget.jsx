"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Inbox,
  MessageSquareText,
  PackageCheck,
  Truck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { cn, formatNumber } from "@/lib/utils";
import { useAuthStore } from "@/store/use-auth-store";

export function ActionInboxWidget({ kpis }) {
  const user = useAuthStore((s) => s.user);

  const items = [
    {
      key: "courier",
      title: "سفارش پیک فوری تهران",
      subtitle: "نیازمند ارسال سریع از انبار",
      count: Number(kpis?.urgentCourierCount) || 0,
      href: "/admin/orders",
      permission: "orders:manage",
      icon: Truck,
      tone: "orange",
    },
    {
      key: "processing",
      title: "سفارش‌های منتظر بسته‌بندی",
      subtitle: "در صف آماده‌سازی انبار",
      count: Number(kpis?.pendingProcessingCount) || 0,
      href: "/admin/orders",
      permission: "orders:manage",
      icon: PackageCheck,
      tone: "sky",
    },
    {
      key: "reviews",
      title: "نظرات در انتظار تایید",
      subtitle: "دیدگاه‌های بررسی‌نشده خریداران",
      count: Number(kpis?.pendingReviewsCount) || 0,
      href: "/admin/reviews",
      permission: "reviews:manage",
      icon: MessageSquareText,
      tone: "amber",
    },
    {
      key: "stock",
      title: "کسری و هشدار موجودی",
      subtitle:
        (kpis?.outOfStockCount || 0) > 0
          ? `شامل ${formatNumber(kpis.outOfStockCount)} کالای ناموجود`
          : "قطعات دارای موجودی ۵ عدد و کمتر",
      count: Number(kpis?.lowStockCount) || 0,
      href: "/admin/inventory?stockStatus=critical",
      permission: "pricing:manage",
      icon: AlertTriangle,
      tone: (kpis?.outOfStockCount || 0) > 0 ? "red" : "amber",
    },
  ];

  const visibleItems = items.filter((item) =>
    hasAdminPermission(user, item.permission)
  );
  const totalTasks = visibleItems.reduce((sum, item) => sum + item.count, 0);

  const toneClasses = {
    orange: "bg-orange-50 text-accent border-orange-200",
    sky: "bg-sky-50 text-sky-700 border-sky-200",
    amber: "bg-amber-50 text-amber-700 border-amber-200",
    red: "bg-red-50 text-red-700 border-red-200",
  };

  return (
    <Card className="bg-white h-full flex flex-col justify-between">
      <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2">
        <div>
          <CardTitle className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
            <Inbox className="h-5 w-5 text-accent" />
            <span>صندوق کارهای امروز</span>
          </CardTitle>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            موارد نیازمند پیگیری فوری
          </p>
        </div>

        <Badge
          variant={totalTasks > 0 ? "warning" : "success"}
          className="text-xs font-extrabold tabular-nums shrink-0"
        >
          {formatNumber(totalTasks)} مورد
        </Badge>
      </CardHeader>

      <CardContent className="space-y-2.5 flex-1 flex flex-col justify-between">
        <div className="space-y-2.5">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const hasItems = item.count > 0;
            return (
              <Link
                key={item.key}
                href={item.href}
                className={cn(
                  "group flex items-center justify-between gap-3 rounded-xl border p-3 transition-colors",
                  hasItems
                    ? "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                    : "border-slate-100 bg-slate-50/50 hover:bg-slate-50"
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
                      hasItems
                        ? toneClasses[item.tone]
                        : "bg-slate-100 text-slate-400 border-slate-200"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900 group-hover:text-accent transition-colors">
                      {item.title}
                    </p>
                    <p className="truncate text-xs text-slate-500 mt-0.5">
                      {item.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular-nums",
                      hasItems
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-500"
                    )}
                  >
                    {formatNumber(item.count)}
                  </span>
                  <ArrowLeft className="h-4 w-4 text-slate-400 group-hover:text-slate-700 transition-colors" />
                </div>
              </Link>
            );
          })}
        </div>

        {totalTasks === 0 && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>تمام کارهای عملیاتی امروز رسیدگی شده‌اند.</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
