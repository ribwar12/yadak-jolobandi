"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Eye, Search, ShoppingBag } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAdminOrders } from "@/hooks/queries/use-admin";
import { formatPersianDate, ORDER_STATUS_META } from "@/lib/order-status";
import { cn, formatNumber, formatPrice } from "@/lib/utils";
import { OrderDetailDrawer } from "./order-detail-drawer";

const STATUS_TABS = [
  { key: "all", label: "همه سفارش‌ها" },
  { key: "processing", label: "آماده‌سازی انبار" },
  { key: "pending_payment", label: "در انتظار پرداخت" },
  { key: "shipped", label: "ارسال‌شده" },
  { key: "delivered", label: "تحویل مشتری" },
  { key: "cancelled", label: "لغوشده" },
];

export function OrdersManagerView() {
  const searchParams = useSearchParams();
  const initialOrderId = searchParams.get("orderId");

  const [status, setStatus] = useState("all");
  const [shippingMethod, setShippingMethod] = useState("all");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [activeOrder, setActiveOrder] = useState(null);

  const { data, isLoading } = useAdminOrders({
    status: status !== "all" ? status : undefined,
    shippingMethod: shippingMethod !== "all" ? shippingMethod : undefined,
    q: q.trim() || undefined,
    page,
    pageSize: 20,
  });

  const orders = data?.items || [];
  const counts = data?.counts || {};
  const totalPages = data?.totalPages || 1;

  useEffect(() => {
    if (!initialOrderId || orders.length === 0) return;
    const found = orders.find(
      (o) => o.id.toUpperCase() === initialOrderId.toUpperCase()
    );
    if (found) {
      setActiveOrder(found);
    }
  }, [initialOrderId, orders]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {STATUS_TABS.map((tab) => {
          const count = counts[tab.key] ?? 0;
          const active = status === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setStatus(tab.key);
                setPage(1);
              }}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors",
                active
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs tabular-nums",
                  active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                )}
              >
                {formatNumber(count)}
              </span>
            </button>
          );
        })}
      </div>

      <Card className="bg-white p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="جستجو با کد سفارش (YDK-...)، نام خریدار، موبایل یا کد رهگیری پستی..."
              className="pr-9 h-10 text-sm"
            />
          </div>

          <Select
            value={shippingMethod}
            onValueChange={(v) => {
              setShippingMethod(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-10 text-sm">
              <SelectValue placeholder="همه روش‌های ارسال" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه روش‌های ارسال</SelectItem>
              <SelectItem value="courier">پیک فوری تهران</SelectItem>
              <SelectItem value="tipax">تیپاکس و باربری</SelectItem>
              <SelectItem value="post">پست پیشتاز</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Card className="bg-white overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={ShoppingBag}
              title="سفارشی یافت نشد"
              description="سفارشی با فیلتر فعلی ثبت نشده است."
              actionLabel="نمایش همه سفارش‌ها"
              onAction={() => {
                setStatus("all");
                setShippingMethod("all");
                setQ("");
              }}
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>کد سفارش و تاریخ</TableHead>
                <TableHead>مشتری</TableHead>
                <TableHead>اقلام و ارسال</TableHead>
                <TableHead>کد رهگیری مرسوله</TableHead>
                <TableHead>مبلغ کل</TableHead>
                <TableHead>وضعیت</TableHead>
                <TableHead className="text-left">مدیریت</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => {
                const statusMeta =
                  ORDER_STATUS_META[order.status] || ORDER_STATUS_META.processing;

                return (
                  <TableRow key={order.id}>
                    <TableCell>
                      <div className="font-mono text-sm font-black text-slate-900">
                        {order.id}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {formatPersianDate(order.createdAt)}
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
                      <div className="text-sm font-semibold text-slate-800">
                        {formatNumber(order.items?.length || 0)} قلم کالا
                      </div>
                      <div className="text-xs text-slate-500 max-w-[220px] truncate mt-0.5">
                        {order.shippingMethodTitle}
                      </div>
                    </TableCell>

                    <TableCell className="font-mono text-xs sm:text-sm text-slate-700">
                      {order.postalTrackingCode || "ثبت نشده"}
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
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setActiveOrder(order)}
                        className="h-9 text-xs sm:text-sm font-bold gap-1.5"
                      >
                        <Eye className="h-4 w-4" />
                        <span>بررسی و تغییر</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3.5 text-sm">
            <span className="text-slate-600 font-medium tabular-nums">
              صفحه {formatNumber(page)} از {formatNumber(totalPages)}
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                قبلی
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                بعدی
              </Button>
            </div>
          </div>
        )}
      </Card>

      <OrderDetailDrawer
        order={activeOrder}
        open={Boolean(activeOrder)}
        onOpenChange={(open) => !open && setActiveOrder(null)}
      />
    </div>
  );
}
