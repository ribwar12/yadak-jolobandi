"use client";

import { useEffect } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import {
  Activity,
  AlertCircle,
  ExternalLink,
  Loader2,
  MapPin,
  Phone,
  Printer,
} from "lucide-react";
import { OrderTimeline } from "@/components/storefront/order/order-timeline";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useUpdateAdminOrder } from "@/hooks/queries/use-admin";
import {
  formatPersianDate,
  formatRelativeTimePersian,
  getLatestOrderEvent,
  ORDER_STATUS_META,
  QUICK_STATUS_EVENTS,
} from "@/lib/order-status";
import { cn, formatNumber, formatPrice } from "@/lib/utils";
import { adminOrderUpdateSchema } from "@/schemas/admin.schema";
import { LivePulseDot, OrderStatusHistoryList } from "./order-live-tracker";

export function OrderDetailDrawer({ order, open, onOpenChange }) {
  const updateOrder = useUpdateAdminOrder();

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(adminOrderUpdateSchema),
    defaultValues: {
      status: order?.status || "processing",
      postalTrackingCode: order?.postalTrackingCode || "",
      adminNote: order?.adminNote || "",
      liveStatusNote: "",
      restoreStock: false,
    },
  });

  useEffect(() => {
    if (order && open) {
      reset({
        status: order.status || "processing",
        postalTrackingCode: order.postalTrackingCode || "",
        adminNote: order.adminNote || "",
        liveStatusNote: "",
        restoreStock: false,
      });
    }
  }, [order?.id, order?.status, order?.postalTrackingCode, order?.adminNote, open, reset]);

  if (!order) return null;

  const selectedStatus = watch("status");
  const canRestoreStock =
    selectedStatus === "cancelled" &&
    order.paymentStatus === "paid" &&
    !order.stockRestored;

  const statusMeta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.processing;
  const latestEvent = getLatestOrderEvent(order);
  const quickPresets = QUICK_STATUS_EVENTS[selectedStatus] || [];

  const onSubmit = async (values) => {
    await updateOrder.mutateAsync({
      id: order.id,
      payload: values,
    });
    setValue("liveStatusNote", "");
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader className="border-b border-slate-200 pb-4">
          <div className="flex items-center justify-between gap-2 pl-8">
            <SheetTitle className="font-mono text-lg font-semibold text-slate-900">
              سفارش {order.id}
            </SheetTitle>
            <Badge className={cn("text-xs gap-1.5", statusMeta.badgeClass)}>
              <LivePulseDot status={order.status} />
              <span>{statusMeta.label}</span>
            </Badge>
          </div>
          <SheetDescription className="text-xs sm:text-sm text-slate-500">
            ثبت‌شده در {formatPersianDate(order.createdAt)} • کد پرداخت:{" "}
            <span className="font-mono">{order.paymentRefId || "—"}</span>
          </SheetDescription>
        </SheetHeader>

        <div className="mt-5 space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-accent shrink-0" />
                <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                  وضعیت لحظه‌ای کالا و سفارش
                </h3>
              </div>
              <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                بروزرسانی: {formatRelativeTimePersian(latestEvent?.at || order.updatedAt || order.createdAt)}
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800">
              <LivePulseDot status={order.status} />
              <span>{statusMeta.liveText}</span>
            </div>

            <OrderTimeline
              status={order.status}
              paymentStatus={order.paymentStatus}
            />

            <div className="pt-1">
              <p className="text-xs font-semibold text-slate-700 mb-2.5">
                گزارش رویدادهای لحظه‌ای:
              </p>
              <OrderStatusHistoryList order={order} />
            </div>
          </div>

          {order.customer?.notes && (
            <div className="flex items-start gap-2.5 rounded-xl bg-amber-50 p-4 text-sm text-amber-950">
              <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">یادداشت مهم مشتری:</p>
                <p className="mt-1 leading-relaxed font-medium">{order.customer.notes}</p>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900">{order.customer?.fullName}</span>
              <span
                dir="ltr"
                className="inline-flex items-center gap-1.5 font-mono font-medium text-slate-700"
              >
                <Phone className="h-4 w-4 text-slate-400" />
                {order.customer?.phone}
              </span>
            </div>
            <div className="flex items-start gap-2 text-slate-600 leading-relaxed">
              <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
              <span>
                {order.customer?.province}، {order.customer?.city} —{" "}
                {order.customer?.address} (کد پستی: {order.customer?.postalCode || "—"})
              </span>
            </div>
            <div className="pt-1 text-slate-700 font-medium">
              روش ارسال: <span className="text-slate-900">{order.shippingMethodTitle}</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-800 flex items-center justify-between gap-2">
              <span>اقلام سفارش ({formatNumber(order.items?.length || 0)})</span>
              <span className="text-xs font-medium text-slate-600">
                وضعیت فعلی: {statusMeta.shortLabel || statusMeta.label}
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {(order.items || []).map((item, idx) => (
                <div
                  key={`${item.productId}_${idx}`}
                  className="flex items-center justify-between gap-3 p-3.5 text-sm"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-medium text-slate-900">{item.title}</p>
                      {item.selectedSize && (
                        <span className="rounded border border-orange-200 bg-orange-50 px-1.5 py-0.5 text-[10px] font-bold text-accent">
                          سایز {formatNumber(Number(item.selectedSize)) || item.selectedSize}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-mono text-slate-500">
                      {item.sku} • {item.brandName} • {formatNumber(item.quantity)} عدد ×{" "}
                      {formatPrice(item.finalUnitPrice)}
                    </p>
                    <Badge className={cn("text-[11px] gap-1.5", statusMeta.badgeClass)}>
                      <LivePulseDot status={order.status} className="h-2 w-2" />
                      <span>{statusMeta.liveText}</span>
                    </Badge>
                  </div>
                  <span className="font-semibold text-slate-900 tabular-nums shrink-0">
                    {formatPrice(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>
            <div className="border-t border-slate-200 bg-slate-50 p-4 space-y-2 text-sm tabular-nums">
              <div className="flex justify-between text-slate-600">
                <span>هزینه ارسال</span>
                <span>
                  {order.shippingCost === 0 ? "رایگان" : formatPrice(order.shippingCost)}
                </span>
              </div>
              {order.discountTotal > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>تخفیف</span>
                  <span>{formatPrice(order.discountTotal)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold text-slate-900 pt-2 border-t border-slate-200">
                <span>مبلغ کل سفارش</span>
                <span>{formatPrice(order.payableAmount)}</span>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="rounded-xl border border-slate-200 bg-white p-4 space-y-4"
          >
            <h3 className="text-base font-semibold text-slate-900">بروزرسانی وضعیت و ثبت گزارش لحظه‌ای</h3>

            <div className="space-y-1.5">
              <Label>وضعیت سفارش</Label>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(ORDER_STATUS_META).map(([key, meta]) => (
                        <SelectItem key={key} value={key}>
                          {meta.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.status && (
                <p className="text-xs text-red-600 font-medium">{errors.status.message}</p>
              )}
            </div>

            {canRestoreStock && (
              <label className="flex items-center gap-2.5 rounded-lg bg-amber-50 p-3.5 text-sm font-medium text-amber-900 cursor-pointer">
                <Controller
                  control={control}
                  name="restoreStock"
                  render={({ field }) => (
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={(v) => field.onChange(Boolean(v))}
                    />
                  )}
                />
                <span>بازگرداندن موجودی اقلام این سفارش به انبار</span>
              </label>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="order-live-note">گزارش لحظه‌ای وضعیت مرسوله (ثبت در تایم‌لاین)</Label>
              <Input
                id="order-live-note"
                {...register("liveStatusNote")}
                placeholder="مثلاً: قطعات بسته‌بندی و تحویل پیک آقای اسدی شد..."
              />
              {quickPresets.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {quickPresets.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        setValue("liveStatusNote", preset, { shouldDirty: true })
                      }
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="order-tracking">کد رهگیری پستی / بارنامه (۵ رقمی)</Label>
              <Input
                id="order-tracking"
                dir="ltr"
                maxLength={5}
                {...register("postalTrackingCode")}
                placeholder="مثلاً: 45120"
                className="font-mono text-left"
              />
              {errors.postalTrackingCode && (
                <p className="text-xs text-red-600 font-medium">
                  {errors.postalTrackingCode.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="order-admin-note">یادداشت داخلی انباردار / مدیر</Label>
              <Input
                id="order-admin-note"
                {...register("adminNote")}
                placeholder="تحویل پیک آقای اسدی شد / بسته‌بندی انجام شد..."
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                asChild
                className="h-10 gap-1.5 text-sm font-medium"
              >
                <Link href={`/order-success/${encodeURIComponent(order.id)}`} target="_blank">
                  <Printer className="h-4 w-4" />
                  <span>چاپ فاکتور رسمی</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </Button>

              <Button
                type="submit"
                disabled={updateOrder.isPending}
                className="h-10 bg-accent hover:bg-orange-700 text-white font-medium text-sm"
              >
                {updateOrder.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin ml-2" />
                )}
                ثبت و بروزرسانی لحظه‌ای
              </Button>
            </div>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
