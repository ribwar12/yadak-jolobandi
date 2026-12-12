"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, PackageSearch } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPersianDate, ORDER_STATUS_META } from "@/lib/order-status";
import { cn, formatNumber, formatPrice } from "@/lib/utils";

const FILTERS = [
  { key: "all", label: "همه" },
  { key: "courier", label: "پیک فوری تهران" },
  { key: "county", label: "ارسال شهرستان" },
];

const SHORT_SHIPPING_LABELS = {
  courier: "پیک تهران",
  tipax: "تیپاکس",
  post: "پست پیشتاز",
};

export function UrgentOrdersTable({ orders = [] }) {
  const [filter, setFilter] = useState("all");

  const filtered = orders.filter((order) => {
    if (filter === "courier") return order.shippingMethod === "courier";
    if (filter === "county") return order.shippingMethod !== "courier";
    return true;
  });

  return (
    <Card className="bg-white h-full flex flex-col">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <CardTitle className="text-base sm:text-lg font-black text-slate-900">
            سفارش‌های نیازمند بررسی و ارسال
          </CardTitle>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            سفارش‌های در حال آماده‌سازی انبار یا در انتظار تایید پرداخت
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={cn(
                "rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-bold transition-colors",
                filter === f.key
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="p-0 flex-1 flex flex-col justify-between">
        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={PackageSearch}
              title="سفارش فوری در این بخش وجود ندارد"
              description="تمام سفارش‌های این دسته پردازش شده‌اند."
              className="py-8"
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>کد سفارش</TableHead>
                <TableHead>خریدار و تماس</TableHead>
                <TableHead>اقلام</TableHead>
                <TableHead>روش ارسال</TableHead>
                <TableHead>مبلغ</TableHead>
                <TableHead>وضعیت</TableHead>
                <TableHead className="text-left">اقدام</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((order) => {
                const statusMeta =
                  ORDER_STATUS_META[order.status] || ORDER_STATUS_META.processing;
                const isUrgentCourier = order.shippingMethod === "courier";

                return (
                  <TableRow key={order.id}>
                    <TableCell className="font-mono font-bold text-sm text-slate-900">
                      <div>{order.id}</div>
                      <div className="mt-0.5 font-sans text-xs font-normal text-slate-500">
                        {formatPersianDate(order.createdAt, false)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-bold text-slate-900">
                        {order.customer?.fullName || "—"}
                      </div>
                      <div
                        dir="ltr"
                        className="text-xs font-mono text-slate-500 text-right mt-0.5"
                      >
                        {order.customer?.phone}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-semibold text-slate-800 max-w-[230px] truncate">
                        {order.items?.[0]?.title}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                        <span>{formatNumber(order.items?.length || 0)} قلم</span>
                        {order.primaryCarName && (
                          <Badge variant="secondary" className="text-xs px-2 py-0.5">
                            {order.primaryCarName}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-bold",
                          isUrgentCourier
                            ? "border-orange-200 bg-orange-50 text-orange-700"
                            : "border-slate-200 bg-slate-50 text-slate-700"
                        )}
                      >
                        {SHORT_SHIPPING_LABELS[order.shippingMethod] ||
                          order.shippingMethodTitle}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm font-extrabold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatPrice(order.payableAmount)}
                    </TableCell>
                    <TableCell>
                      <Badge className={cn("border text-xs", statusMeta.badgeClass)}>
                        {statusMeta.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-left">
                      <Button asChild size="sm" variant="outline" className="h-9 text-xs sm:text-sm font-bold gap-1.5">
                        <Link href={`/admin/orders?orderId=${encodeURIComponent(order.id)}`}>
                          <Eye className="h-4 w-4" />
                          <span>بررسی</span>
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}

        <div className="flex justify-end border-t border-slate-100 px-5 py-3.5">
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-accent hover:text-orange-700"
          >
            <span>مشاهده همه سفارش‌ها</span>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
