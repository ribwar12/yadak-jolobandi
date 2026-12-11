"use client";

import { AlertTriangle, Banknote, PackageCheck, ShieldCheck, Truck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn, formatNumber, formatPrice } from "@/lib/utils";

export function KpiCards({ kpis }) {
  const cards = [
    {
      title: "مجموع فروش تاییدشده",
      value: formatPrice(kpis?.totalRevenue || 0),
      subtitle: `${formatNumber(kpis?.paidOrdersCount || 0)} سفارش پرداخت‌شده موفق`,
      icon: Banknote,
      iconBg: "bg-emerald-50 text-emerald-600 border-emerald-200",
    },
    {
      title: "سفارش‌های در صف خروج انبار",
      value: `${formatNumber(kpis?.pendingProcessingCount || 0)} سفارش`,
      subtitle:
        (kpis?.urgentCourierCount || 0) > 0
          ? `${formatNumber(kpis.urgentCourierCount)} مورد پیک فوری تهران`
          : "آماده بررسی و بسته‌بندی",
      icon: Truck,
      iconBg: "bg-sky-50 text-sky-600 border-sky-200",
      highlight: (kpis?.urgentCourierCount || 0) > 0,
    },
    {
      title: "هشدار کسری بحرانی انبار",
      value: `${formatNumber(kpis?.lowStockCount || 0)} قلم کالا`,
      subtitle:
        (kpis?.outOfStockCount || 0) > 0
          ? `شامل ${formatNumber(kpis.outOfStockCount)} قلم ناموجود`
          : "موجودی ۵ عدد یا کمتر",
      icon: AlertTriangle,
      iconBg:
        (kpis?.lowStockCount || 0) > 0
          ? "bg-amber-50 text-amber-600 border-amber-200"
          : "bg-slate-100 text-slate-600 border-slate-200",
    },
    {
      title: "وضعیت فروشگاه و کاتالوگ",
      value: kpis?.priceUpdateMode ? "حالت نوسان بازار" : "فروشگاه فعال",
      subtitle: `${formatNumber(kpis?.activeProductsCount || 0)} از ${formatNumber(
        kpis?.totalProductsCount || 0
      )} قطعه فعال`,
      icon: kpis?.priceUpdateMode ? ShieldCheck : PackageCheck,
      iconBg: kpis?.priceUpdateMode
        ? "bg-amber-50 text-amber-600 border-amber-200"
        : "bg-orange-50 text-accent border-orange-200",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.title} className="bg-white">
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-500">{card.title}</p>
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
              <p
                className={cn(
                  "mt-3 text-xs font-semibold",
                  card.highlight ? "text-orange-600" : "text-slate-500"
                )}
              >
                {card.subtitle}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
