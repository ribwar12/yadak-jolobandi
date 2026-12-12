"use client";

import { useState } from "react";
import {
  Banknote,
  BarChart3,
  Download,
  MapPin,
  Percent,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAdminReports } from "@/hooks/queries/use-admin";
import { formatPersianDate } from "@/lib/order-status";
import { cn, formatNumber, formatPrice } from "@/lib/utils";

const RANGE_OPTIONS = [
  { key: "7d", label: "۷ روز اخیر" },
  { key: "30d", label: "۳۰ روز اخیر" },
  { key: "90d", label: "۳ ماه اخیر" },
  { key: "all", label: "کل تاریخچه" },
];

export function ReportsView() {
  const [range, setRange] = useState("all");
  const { data, isLoading } = useAdminReports({ range });

  const kpis = data?.kpis || {};
  const timeline = data?.timeline || [];
  const salesByProvince = data?.salesByProvince || [];
  const topProducts = data?.topProducts || [];
  const topBrands = data?.topBrands || [];
  const paidOrders = data?.orders || [];

  const maxTimelineRevenue = Math.max(
    1,
    ...timeline.map((t) => Number(t.revenue) || 0)
  );

  const handleExportAccountingCsv = () => {
    if (paidOrders.length === 0) return;

    const headers = [
      "شماره سفارش",
      "تاریخ ثبت",
      "مشتری",
      "موبایل",
      "استان",
      "شهر",
      "نوع خرید",
      "جمع کل کالا",
      "تخفیف محصول",
      "کد تخفیف",
      "مبلغ کد تخفیف",
      "هزینه ارسال",
      "مبلغ نهایی پرداخت‌شده (تومان)",
      "کد پیگیری پرداخت",
    ];

    const rows = paidOrders.map((o) =>
      [
        o.id,
        o.createdAt,
        `"${(o.customer?.fullName || "").replace(/"/g, '""')}"`,
        o.customer?.phone || "",
        `"${(o.customer?.province || "").replace(/"/g, '""')}"`,
        `"${(o.customer?.city || "").replace(/"/g, '""')}"`,
        o.isWholesaleOrder ? "همکار B2B" : "عادی",
        o.subtotal || 0,
        o.discountTotal || 0,
        o.couponCode || "",
        o.couponDiscount || 0,
        o.shippingCost || 0,
        o.payableAmount || 0,
        o.paymentRefId || "",
      ].join(",")
    );

    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `yadak-financial-report-${range}-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-14 w-full rounded-xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setRange(opt.key)}
              className={cn(
                "rounded-lg border px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors",
                range === opt.key
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={handleExportAccountingCsv}
          disabled={paidOrders.length === 0}
          className="h-10 gap-1.5 text-sm font-bold shrink-0"
        >
          <Download className="h-4 w-4" />
          <span>خروجی اکسل حسابداری (CSV)</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="bg-white">
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-slate-500">درآمد خالص بازه</p>
              <p className="mt-2 text-2xl font-black text-slate-900 tabular-nums">
                {formatPrice(kpis.totalRevenue || 0)}
              </p>
              <p className="mt-2 text-xs font-semibold text-emerald-700">
                {formatNumber(kpis.ordersCount || 0)} سفارش پرداخت‌شده موفق
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-600 shrink-0">
              <Banknote className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-slate-500">میانگین ارزش هر سفارش</p>
              <p className="mt-2 text-2xl font-black text-slate-900 tabular-nums">
                {formatPrice(kpis.avgOrderValue || 0)}
              </p>
              <p className="mt-2 text-xs font-semibold text-slate-500">
                {formatNumber(kpis.wholesaleOrdersCount || 0)} سفارش همکار (B2B)
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 text-sky-600 shrink-0">
              <TrendingUp className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-slate-500">کل تخفیف‌های اعطاشده</p>
              <p className="mt-2 text-2xl font-black text-orange-600 tabular-nums">
                {formatPrice(kpis.totalDiscounts || 0)}
              </p>
              <p className="mt-2 text-xs font-semibold text-slate-500">
                شامل {formatPrice(kpis.couponDiscounts || 0)} از کدهای تخفیف
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-orange-200 bg-orange-50 text-accent shrink-0">
              <Percent className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardContent className="p-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-slate-500">تعداد کل فاکتورها</p>
              <p className="mt-2 text-2xl font-black text-slate-900 tabular-nums">
                {formatNumber(kpis.ordersCount || 0)} فاکتور
              </p>
              <p className="mt-2 text-xs font-semibold text-slate-500">
                در {formatNumber(salesByProvince.length)} استان کشور
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-700 shrink-0">
              <ShoppingBag className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="bg-white lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg font-black">
              <BarChart3 className="h-5 w-5 text-accent" />
              <span>روند فروش روزانه</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {timeline.length === 0 ? (
              <EmptyState
                title="سفارشی در این بازه زمانی ثبت نشده است"
                description="بازه زمانی را روی «کل تاریخچه» قرار دهید."
                className="py-8"
              />
            ) : (
              <div className="space-y-3">
                {timeline.map((row) => {
                  const widthPercent = Math.max(
                    8,
                    Math.round((row.revenue / maxTimelineRevenue) * 100)
                  );
                  return (
                    <div key={row.date} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs sm:text-sm">
                        <span className="font-bold text-slate-700">
                          {formatPersianDate(row.date, false)}
                        </span>
                        <span className="font-black text-slate-900 tabular-nums">
                          {formatPrice(row.revenue)} ({formatNumber(row.ordersCount)} سفارش)
                        </span>
                      </div>
                      <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-accent transition-all"
                          style={{ width: `${widthPercent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-white lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg font-black">
              <MapPin className="h-5 w-5 text-accent" />
              <span>فروش بر اساس استان</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {salesByProvince.length === 0 ? (
              <p className="text-sm text-slate-500">داده‌ای برای نمایش وجود ندارد.</p>
            ) : (
              salesByProvince.map((prov) => (
                <div
                  key={prov.province}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-bold text-slate-900">{prov.province}</p>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      {formatNumber(prov.ordersCount)} سفارش
                    </p>
                  </div>
                  <span className="font-black text-slate-900 tabular-nums">
                    {formatPrice(prov.revenue)}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="bg-white lg:col-span-7 overflow-hidden">
          <CardHeader>
            <CardTitle className="text-base sm:text-lg font-black">
              پرفروش‌ترین قطعات و پک‌ها
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>قطعه</TableHead>
                  <TableHead>برند</TableHead>
                  <TableHead>تعداد فروش</TableHead>
                  <TableHead>ارزش تخمینی</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topProducts.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div className="text-sm font-bold text-slate-900 line-clamp-1 max-w-xs">
                        {item.title}
                      </div>
                      <div className="text-xs font-mono text-slate-400">{item.sku}</div>
                    </TableCell>
                    <TableCell className="text-xs sm:text-sm text-slate-600">
                      {item.brandName}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-xs tabular-nums">
                        {formatNumber(item.salesCount)} عدد
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm font-extrabold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatPrice(item.estimatedRevenue)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="bg-white lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base sm:text-lg font-black">
              سهم فروش برندهای تولیدکننده
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3.5">
            {topBrands.map((b) => (
              <div key={b.brandName} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold text-slate-800">{b.brandName}</span>
                  <span className="font-extrabold text-slate-900 tabular-nums">
                    {formatNumber(b.sharePercent)}٪ ({formatNumber(b.salesCount)} عدد)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-slate-900 transition-all"
                    style={{ width: `${Math.min(100, Math.max(4, b.sharePercent))}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
