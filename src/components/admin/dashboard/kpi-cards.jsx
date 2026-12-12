"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpLeft,
  Banknote,
  MessageSquareText,
  Truck,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { cn, formatNumber, formatPrice } from "@/lib/utils";
import { useAuthStore } from "@/store/use-auth-store";

export function KpiCards({ kpis }) {
  const user = useAuthStore((s) => s.user);

  const cards = [
    {
      title: "فروش تاییدشده",
      value: formatPrice(kpis?.totalRevenue || 0),
      subtitle:
        (kpis?.avgOrderValue || 0) > 0
          ? `میانگین سفارش: ${formatPrice(kpis.avgOrderValue)}`
          : `${formatNumber(kpis?.paidOrdersCount || 0)} سفارش پرداخت‌شده`,
      icon: Banknote,
      topAccent: "border-t-emerald-500",
      iconBg: "bg-emerald-50 text-emerald-700 border-emerald-200",
      href: "/admin/reports",
      permission: "reports:view",
    },
    {
      title: "سفارش‌های منتظر ارسال",
      value: `${formatNumber(kpis?.pendingProcessingCount || 0)} سفارش`,
      subtitle:
        (kpis?.urgentCourierCount || 0) > 0
          ? `${formatNumber(kpis.urgentCourierCount)} مورد پیک فوری تهران`
          : "صف ارسال به‌روز است",
      icon: Truck,
      topAccent: "border-t-sky-500",
      iconBg: "bg-sky-50 text-sky-700 border-sky-200",
      highlight: (kpis?.urgentCourierCount || 0) > 0,
      href: "/admin/orders",
      permission: "orders:manage",
    },
    {
      title: "هشدار کسری انبار",
      value: `${formatNumber(kpis?.lowStockCount || 0)} قلم کالا`,
      subtitle:
        (kpis?.outOfStockCount || 0) > 0
          ? `شامل ${formatNumber(kpis.outOfStockCount)} قلم ناموجود`
          : "موجودی ۵ عدد یا کمتر",
      icon: AlertTriangle,
      topAccent: (kpis?.lowStockCount || 0) > 0 ? "border-t-amber-500" : "border-t-slate-300",
      iconBg:
        (kpis?.lowStockCount || 0) > 0
          ? "bg-amber-50 text-amber-700 border-amber-200"
          : "bg-slate-100 text-slate-600 border-slate-200",
      href: "/admin/inventory?stockStatus=critical",
      permission: "pricing:manage",
    },
    {
      title: "نظرات و کاتالوگ فعال",
      value: `${formatNumber(kpis?.pendingReviewsCount || 0)} نظر جدید`,
      subtitle: `${formatNumber(kpis?.activeProductsCount || 0)} از ${formatNumber(
        kpis?.totalProductsCount || 0
      )} قطعه فعال`,
      icon: MessageSquareText,
      topAccent: "border-t-orange-500",
      iconBg: "bg-orange-50 text-accent border-orange-200",
      highlight: (kpis?.pendingReviewsCount || 0) > 0,
      href: "/admin/reviews",
      permission: "reviews:manage",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        const canNavigate = hasAdminPermission(user, card.permission);

        const content = (
          <Card
            className={cn(
              "bg-white border-t-2 h-full transition-all",
              card.topAccent,
              canNavigate && "hover:border-slate-300 hover:shadow-md cursor-pointer"
            )}
          >
            <CardContent className="p-5 flex flex-col justify-between h-full">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-slate-500">
                    {card.title}
                  </p>
                  <p className="mt-2 text-2xl font-black text-slate-900 tabular-nums truncate">
                    {card.value}
                  </p>
                </div>
                <div
                  className={cn(
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border",
                    card.iconBg
                  )}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <p
                  className={cn(
                    "text-xs font-semibold truncate tabular-nums",
                    card.highlight ? "text-orange-600" : "text-slate-500"
                  )}
                >
                  {card.subtitle}
                </p>
                {canNavigate && (
                  <ArrowUpLeft className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                )}
              </div>
            </CardContent>
          </Card>
        );

        return canNavigate ? (
          <Link key={card.title} href={card.href} className="block h-full">
            {content}
          </Link>
        ) : (
          <div key={card.title} className="h-full">
            {content}
          </div>
        );
      })}
    </div>
  );
}
