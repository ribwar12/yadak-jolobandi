"use client";

import Link from "next/link";
import { ChevronLeft, Package, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { formatPersianDate, ORDER_STATUS_META } from "@/lib/order-status";
import { cn, formatNumber, formatPrice } from "@/lib/utils";

export function OrdersSection({ orders = [], isLoading = false }) {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h1 className="text-lg sm:text-xl font-black text-slate-900">
          سفارش‌های من
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          تاریخچه سفارش‌ها و وضعیت ارسال آن‌ها
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-36 w-full rounded-2xl" />
          <Skeleton className="h-36 w-full rounded-2xl" />
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title="هنوز سفارشی ثبت نکرده‌اید"
          description="بعد از ثبت سفارش، اطلاعات کامل مرسوله و فاکتور رسمی را اینجا مشاهده می‌کنید."
          actionLabel="مشاهده محصولات"
          actionHref="/products"
          className="rounded-2xl border border-slate-200 bg-white py-14"
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const statusMeta =
              ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending_payment;

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
                    <span className="font-mono font-black text-slate-900">
                      {order.id}
                    </span>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-500">
                      {formatPersianDate(order.createdAt, false)}
                    </span>
                  </div>

                  <span
                    className={cn(
                      "rounded-lg border px-2.5 py-1 text-xs font-bold",
                      statusMeta.badgeClass
                    )}
                  >
                    {statusMeta.label}
                  </span>
                </div>

                <div className="space-y-2">
                  {order.items?.map((item, idx) => (
                    <div
                      key={`${item.productId}-${idx}`}
                      className="flex items-center justify-between gap-2 text-xs text-slate-700"
                    >
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        <span className="font-semibold line-clamp-1">
                          {item.title}
                        </span>
                        {item.selectedSize && (
                          <span className="rounded border border-orange-200 bg-orange-50 px-1.5 py-0.5 text-[10px] font-extrabold text-accent shrink-0">
                            سایز {formatNumber(Number(item.selectedSize)) || item.selectedSize}
                          </span>
                        )}
                      </div>
                      <span className="text-slate-500 whitespace-nowrap tabular-nums shrink-0">
                        {formatNumber(item.quantity)} عدد
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                  <div className="text-xs sm:text-sm">
                    <span className="text-slate-500">مبلغ کل: </span>
                    <strong className="font-black text-slate-900 tabular-nums">
                      {formatPrice(order.payableAmount)}
                    </strong>
                  </div>

                  <div className="flex items-center gap-2">
                    {order.paymentStatus === "pending" && (
                      <Button
                        variant="accent"
                        size="sm"
                        className="h-8 text-xs font-bold"
                        asChild
                      >
                        <Link
                          href={`/payment/mock-gateway?orderId=${encodeURIComponent(
                            order.id
                          )}`}
                        >
                          پرداخت سفارش
                        </Link>
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 text-xs font-bold"
                      asChild
                    >
                      <Link
                        href={`/order-success/${encodeURIComponent(order.id)}`}
                      >
                        <Printer className="h-3.5 w-3.5 text-accent" />
                        <span>مشاهده فاکتور و جزئیات</span>
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
