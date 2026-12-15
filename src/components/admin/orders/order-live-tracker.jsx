"use client";

import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Clock,
  Eye,
  Loader2,
  MapPin,
  Package,
  Truck,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  formatPersianDate,
  formatPersianTime,
  formatRelativeTimePersian,
  getLatestOrderEvent,
  getOrderActiveStepIndex,
  getOrderStatusHistory,
  ORDER_STATUS_META,
  ORDER_TIMELINE_STEPS,
} from "@/lib/order-status";
import { cn, formatNumber, formatPrice } from "@/lib/utils";

export function LivePulseDot({ status, inverted = false, className }) {
  const meta = ORDER_STATUS_META[status] || ORDER_STATUS_META.pending_payment;

  return (
    <span className={cn("relative inline-flex h-2.5 w-2.5 shrink-0", className)}>
      {meta.isActive && (
        <span
          className={cn(
            "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75",
            inverted ? "bg-white/75" : meta.dotClass
          )}
        />
      )}
      <span
        className={cn(
          "relative inline-flex rounded-full h-2.5 w-2.5",
          inverted ? "bg-white" : meta.dotClass
        )}
      />
    </span>
  );
}

export function OrderLiveProgressCompact({ order }) {
  const meta = ORDER_STATUS_META[order?.status] || ORDER_STATUS_META.processing;
  const activeStepIndex = getOrderActiveStepIndex(order);
  const latestEvent = getLatestOrderEvent(order);
  const isCancelled = activeStepIndex === -1;

  return (
    <div className="min-w-[190px] max-w-[250px] space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <Badge className={cn("text-xs gap-1.5", meta.badgeClass)}>
          <LivePulseDot status={order?.status} />
          <span>{meta.shortLabel || meta.label}</span>
        </Badge>
        {latestEvent?.at && (
          <span className="text-[11px] font-medium text-slate-500 tabular-nums whitespace-nowrap">
            {formatRelativeTimePersian(latestEvent.at)}
          </span>
        )}
      </div>

      <div
        className="grid grid-cols-5 gap-1"
        aria-label={`پیشرفت سفارش: ${meta.label}`}
      >
        {ORDER_TIMELINE_STEPS.map((step, idx) => {
          const isCompleted = !isCancelled && idx <= activeStepIndex;
          return (
            <span
              key={step.key}
              title={step.title}
              className={cn(
                "h-1.5 rounded-full transition-colors",
                isCancelled
                  ? "bg-red-400"
                  : isCompleted
                    ? meta.barClass
                    : "bg-slate-200"
              )}
            />
          );
        })}
      </div>

      <p className="text-[11px] text-slate-600 truncate font-medium">
        {latestEvent?.note || latestEvent?.title || meta.liveText}
      </p>
    </div>
  );
}

export function OrderStatusHistoryList({ order, maxItems = undefined }) {
  const events = [...getOrderStatusHistory(order)].reverse();
  const visibleEvents = maxItems ? events.slice(0, maxItems) : events;

  if (visibleEvents.length === 0) {
    return (
      <p className="text-xs text-slate-500 py-2">
        هنوز گزارشی برای این سفارش ثبت نشده است.
      </p>
    );
  }

  return (
    <ol className="space-y-3">
      {visibleEvents.map((evt, idx) => {
        const meta = ORDER_STATUS_META[evt.status] || ORDER_STATUS_META.processing;
        const isNewest = idx === 0;
        const isLast = idx === visibleEvents.length - 1;

        return (
          <li key={evt.id || `${evt.stepKey}_${idx}`} className="relative flex gap-3">
            {!isLast && (
              <span
                aria-hidden="true"
                className="absolute right-[7px] top-5 bottom-[-12px] w-px bg-slate-200"
              />
            )}

            <span
              className={cn(
                "relative z-10 mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border bg-white",
                isNewest ? "border-slate-900" : "border-slate-300"
              )}
            >
              {isNewest && meta.isActive ? (
                <LivePulseDot status={evt.status} className="h-2 w-2" />
              ) : (
                <span className={cn("h-2 w-2 rounded-full", meta.dotClass)} />
              )}
            </span>

            <div className="min-w-0 flex-1 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-semibold text-slate-900">
                  {evt.title}
                </span>
                <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                  {formatPersianDate(evt.at)}
                </span>
              </div>
              {evt.note && (
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">{evt.note}</p>
              )}
              {evt.actor && (
                <p className="mt-1 text-[11px] font-medium text-slate-400">
                  ثبت‌کننده: {evt.actor}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function OrderLiveTrackingCard({
  order,
  onQuickAdvance,
  onOpenDetail,
  isUpdating = false,
}) {
  const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.processing;
  const activeStepIndex = getOrderActiveStepIndex(order);
  const history = getOrderStatusHistory(order);
  const latestEvent = history.length > 0 ? history[history.length - 1] : null;
  const isCancelled = activeStepIndex === -1;

  const stepTimes = new Map();
  history.forEach((evt) => {
    if (evt.stepKey && !stepTimes.has(evt.stepKey)) {
      stepTimes.set(evt.stepKey, evt.at);
    }
  });

  return (
    <Card className="bg-white border-slate-200 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-base font-semibold text-slate-900">
              {order.id}
            </span>
            <Badge className={cn("text-xs gap-1.5", meta.badgeClass)}>
              <LivePulseDot status={order.status} />
              <span>{meta.label}</span>
            </Badge>
            {order.postalTrackingCode && (
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
                رهگیری: {order.postalTrackingCode}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
            <span className="font-medium text-slate-800">
              {order.customer?.fullName || "—"}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-slate-400" />
              {order.customer?.province}، {order.customer?.city}
            </span>
            <span className="inline-flex items-center gap-1">
              <Truck className="h-3.5 w-3.5 text-slate-400" />
              {order.shippingMethodTitle}
            </span>
          </div>
        </div>

        <div className="text-left space-y-0.5 shrink-0">
          <div className="text-sm font-semibold text-slate-900 tabular-nums">
            {formatPrice(order.payableAmount)}
          </div>
          <div className="text-[11px] font-medium text-slate-500 tabular-nums">
            آخرین بروزرسانی: {formatRelativeTimePersian(latestEvent?.at || order.updatedAt || order.createdAt)}
          </div>
        </div>
      </div>

      {isCancelled ? (
        <div className="flex items-center gap-2.5 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs sm:text-sm text-red-900">
          <XCircle className="h-5 w-5 text-red-600 shrink-0" />
          <span className="font-medium">{meta.liveText}</span>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:p-4">
          <div className="grid grid-cols-5 gap-1 sm:gap-2">
            {ORDER_TIMELINE_STEPS.map((step, idx) => {
              const isCompleted = idx <= activeStepIndex;
              const isCurrent = idx === activeStepIndex;
              const stepAt = stepTimes.get(step.key);

              return (
                <div
                  key={step.key}
                  className="relative flex flex-col items-center text-center gap-1 min-w-0"
                >
                  {idx < ORDER_TIMELINE_STEPS.length - 1 && (
                    <div
                      aria-hidden="true"
                      className={cn(
                        "hidden sm:block absolute top-3.5 left-0 w-[calc(50%-1.15rem)] h-0.5",
                        idx < activeStepIndex ? "bg-emerald-500" : "bg-slate-200"
                      )}
                    />
                  )}
                  {idx > 0 && (
                    <div
                      aria-hidden="true"
                      className={cn(
                        "hidden sm:block absolute top-3.5 right-0 w-[calc(50%-1.15rem)] h-0.5",
                        idx <= activeStepIndex ? "bg-emerald-500" : "bg-slate-200"
                      )}
                    />
                  )}

                  <div
                    className={cn(
                      "relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors",
                      isCompleted
                        ? "bg-emerald-600 border-emerald-600 text-white"
                        : "bg-white border-slate-300 text-slate-400",
                      isCurrent && meta.isActive && "ring-4 ring-sky-100 border-sky-600 bg-sky-600"
                    )}
                  >
                    {isCurrent && meta.isActive ? (
                      <Clock className="h-3.5 w-3.5" />
                    ) : isCompleted ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <Circle className="h-3 w-3" />
                    )}
                  </div>

                  <span
                    className={cn(
                      "text-[10px] sm:text-xs font-medium leading-tight",
                      isCompleted ? "text-slate-900" : "text-slate-400"
                    )}
                  >
                    {step.title}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500 tabular-nums h-3.5">
                    {stepAt ? formatPersianTime(stepAt) : "—"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
          <span className="inline-flex items-center gap-1.5">
            <Package className="h-4 w-4 text-slate-500" />
            وضعیت لحظه‌ای محصولات این سفارش ({formatNumber(order.items?.length || 0)} قلم)
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {(order.items || []).map((item, idx) => (
            <div
              key={`${order.id}_${item.productId}_${idx}`}
              className="flex items-center justify-between gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="font-medium text-slate-900 truncate">{item.title}</p>
                  {item.selectedSize && (
                    <span className="rounded border border-orange-200 bg-orange-50 px-1.5 py-0.5 text-[10px] font-bold text-accent shrink-0">
                      سایز {formatNumber(Number(item.selectedSize)) || item.selectedSize}
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {item.sku} • {formatNumber(item.quantity)} عدد
                </p>
              </div>
              <Badge className={cn("text-[11px] gap-1 shrink-0", meta.badgeClass)}>
                <LivePulseDot status={order.status} className="h-2 w-2" />
                <span>{meta.shortLabel || meta.label}</span>
              </Badge>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
        <div className="min-w-0 text-xs">
          <span className="font-semibold text-slate-800">
            آخرین رویداد ({latestEvent?.title || meta.label}):
          </span>{" "}
          <span className="text-slate-600">
            {latestEvent?.note || meta.liveText}
          </span>
          {latestEvent?.actor && (
            <span className="text-slate-400 mr-1.5">
              ({latestEvent.actor})
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {meta.nextStatus && onQuickAdvance && (
            <Button
              type="button"
              size="sm"
              disabled={isUpdating}
              onClick={() => onQuickAdvance(order, meta.nextStatus)}
              className="h-8 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium gap-1.5"
            >
              {isUpdating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ArrowLeft className="h-3.5 w-3.5" />
              )}
              <span>{meta.nextActionLabel}</span>
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onOpenDetail(order)}
            className="h-8 text-xs font-medium gap-1.5 bg-white"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>ثبت گزارش لحظه‌ای / جزئیات</span>
          </Button>
        </div>
      </div>
    </Card>
  );
}
