"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  Eye,
  LayoutList,
  RefreshCw,
  Search,
  ShoppingBag,
} from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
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
import { useAdminOrders, useUpdateAdminOrder } from "@/hooks/queries/use-admin";
import { formatPersianDate, formatPersianTime } from "@/lib/order-status";
import { cn, formatNumber, formatPrice } from "@/lib/utils";
import { OrderDetailDrawer } from "./order-detail-drawer";
import {
  OrderLiveProgressCompact,
  OrderLiveTrackingCard,
} from "./order-live-tracker";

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
  const initialOrderHandledRef = useRef(false);

  const [status, setStatus] = useState("all");
  const [shippingMethod, setShippingMethod] = useState("all");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState("table");
  const [autoLiveRefresh, setAutoLiveRefresh] = useState(true);
  const [activeOrderId, setActiveOrderId] = useState(null);

  const { data, isLoading, isFetching, dataUpdatedAt, refetch } = useAdminOrders(
    {
      status: status !== "all" ? status : undefined,
      shippingMethod: shippingMethod !== "all" ? shippingMethod : undefined,
      q: q.trim() || undefined,
      page,
      pageSize: 20,
    },
    {
      refetchInterval: autoLiveRefresh ? 15000 : false,
    }
  );

  const updateOrder = useUpdateAdminOrder();

  const orders = data?.items || [];
  const counts = data?.counts || {};
  const totalPages = data?.totalPages || 1;
  const activeOrder = orders.find((o) => o.id === activeOrderId) || null;

  useEffect(() => {
    if (!initialOrderId || initialOrderHandledRef.current || orders.length === 0) return;
    const found = orders.find(
      (o) => o.id.toUpperCase() === initialOrderId.toUpperCase()
    );
    if (found) {
      initialOrderHandledRef.current = true;
      setActiveOrderId(found.id);
    }
  }, [initialOrderId, orders]);

  const handleQuickAdvance = (order, nextStatus) => {
    updateOrder.mutate({
      id: order.id,
      payload: {
        status: nextStatus,
        postalTrackingCode: order.postalTrackingCode || "",
        adminNote: order.adminNote || "",
        restoreStock: false,
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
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
                  "inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors",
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

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                viewMode === "table"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <LayoutList className="h-3.5 w-3.5" />
              <span>نمای جدولی</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("live")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                viewMode === "live"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <Activity className="h-3.5 w-3.5" />
              <span>پیگیری لحظه‌ای</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setAutoLiveRefresh((prev) => !prev)}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors",
              autoLiveRefresh
                ? "border-transparent bg-emerald-50 text-emerald-800"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            )}
            title="بروزرسانی خودکار وضعیت سفارش‌ها هر ۱۵ ثانیه"
          >
            <span className="relative inline-flex h-2 w-2">
              {autoLiveRefresh && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
              )}
              <span
                className={cn(
                  "relative inline-flex rounded-full h-2 w-2",
                  autoLiveRefresh ? "bg-emerald-600" : "bg-slate-400"
                )}
              />
            </span>
            <span>{autoLiveRefresh ? "پایش زنده فعال" : "پایش زنده متوقف"}</span>
            {dataUpdatedAt > 0 && (
              <span className="text-[11px] font-mono opacity-80 tabular-nums">
                ({formatPersianTime(new Date(dataUpdatedAt).toISOString())})
              </span>
            )}
          </button>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-9 w-9 bg-white"
            aria-label="بروزرسانی فوری وضعیت سفارش‌ها"
            title="بروزرسانی فوری"
          >
            <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />
          </Button>
        </div>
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

      {isLoading ? (
        <Card className="bg-white p-6 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </Card>
      ) : orders.length === 0 ? (
        <Card className="bg-white p-8">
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
        </Card>
      ) : viewMode === "live" ? (
        <div className="space-y-4">
          {orders.map((order) => (
            <OrderLiveTrackingCard
              key={order.id}
              order={order}
              isUpdating={
                updateOrder.isPending && updateOrder.variables?.id === order.id
              }
              onQuickAdvance={handleQuickAdvance}
              onOpenDetail={(o) => setActiveOrderId(o.id)}
            />
          ))}
        </div>
      ) : (
        <Card className="bg-white overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>کد سفارش و تاریخ</TableHead>
                <TableHead>مشتری</TableHead>
                <TableHead>اقلام و ارسال</TableHead>
                <TableHead>کد رهگیری مرسوله</TableHead>
                <TableHead>مبلغ کل</TableHead>
                <TableHead>وضعیت لحظه‌ای</TableHead>
                <TableHead className="text-left">مدیریت</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>
                    <div className="font-mono text-sm font-semibold text-slate-900">
                      {order.id}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {formatPersianDate(order.createdAt)}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="text-sm font-medium text-slate-900">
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
                    <div className="text-sm font-medium text-slate-800">
                      {formatNumber(order.items?.length || 0)} قلم کالا
                    </div>
                    <div className="text-xs text-slate-500 max-w-[220px] truncate mt-0.5">
                      {order.shippingMethodTitle}
                    </div>
                  </TableCell>

                  <TableCell className="font-mono text-xs sm:text-sm text-slate-700">
                    {order.postalTrackingCode || "ثبت نشده"}
                  </TableCell>

                  <TableCell className="text-sm font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {formatPrice(order.payableAmount)}
                  </TableCell>

                  <TableCell>
                    <OrderLiveProgressCompact order={order} />
                  </TableCell>

                  <TableCell className="text-left">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setActiveOrderId(order.id)}
                      className="h-9 text-xs sm:text-sm font-medium gap-1.5"
                    >
                      <Eye className="h-4 w-4" />
                      <span>بررسی و پیگیری</span>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {totalPages > 1 && (
        <Card className="bg-white">
          <div className="flex items-center justify-between px-4 py-3.5 text-sm">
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
        </Card>
      )}

      <OrderDetailDrawer
        order={activeOrder}
        open={Boolean(activeOrder)}
        onOpenChange={(open) => !open && setActiveOrderId(null)}
      />
    </div>
  );
}
