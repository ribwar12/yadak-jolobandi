"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BarChart3, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAdminHref } from "@/hooks/use-admin-host";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { cn, formatNumber, formatPrice } from "@/lib/utils";
import { useAuthStore } from "@/store/use-auth-store";

export function SalesTrendWidget({ salesTrend }) {
  const user = useAuthStore((s) => s.user);
  const adminHref = useAdminHref();
  const canViewReports = hasAdminPermission(user, "reports:view");

  const [period, setPeriod] = useState("days30");
  const series =
    period === "days7" ? salesTrend?.days7 || [] : salesTrend?.days30 || [];

  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    const lastNonZeroIdx = series.reduce(
      (acc, pt, idx) => (pt.revenue > 0 ? idx : acc),
      series.length > 0 ? series.length - 1 : -1
    );
    setActiveIndex(lastNonZeroIdx);
  }, [period, series]);

  const maxRevenue = Math.max(...series.map((p) => Number(p.revenue) || 0), 1);
  const periodRevenue = series.reduce((sum, p) => sum + (Number(p.revenue) || 0), 0);
  const periodOrders = series.reduce(
    (sum, p) => sum + (Number(p.ordersCount) || 0),
    0
  );
  const focusedPoint = series[activeIndex] || series[series.length - 1] || null;

  return (
    <Card className="bg-white h-full flex flex-col justify-between">
      <CardHeader className="pb-3 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base sm:text-lg font-semibold text-slate-900 flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-accent" />
              <span>روند فروش و درآمد</span>
            </CardTitle>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 tabular-nums">
              مجموع دوره: <strong className="text-slate-900">{formatPrice(periodRevenue)}</strong>{" "}
              ({formatNumber(periodOrders)} سفارش موفق)
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
              {[
                { key: "days7", label: "۷ روز" },
                { key: "days30", label: "۳۰ روز" },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setPeriod(opt.key)}
                  className={cn(
                    "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                    period === opt.key
                      ? "bg-slate-900 text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {canViewReports && (
              <Link
                href={adminHref("/admin/reports")}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <BarChart3 className="h-3.5 w-3.5 text-accent" />
                <span className="hidden sm:inline">گزارش کامل</span>
                <ArrowLeft className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>

        {focusedPoint && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs">
            <span className="font-medium text-slate-600">
              بازه منتخب:{" "}
              <strong className="text-slate-900">{focusedPoint.label}</strong>
            </span>
            <span className="font-semibold text-slate-900 tabular-nums">
              {formatPrice(focusedPoint.revenue)} •{" "}
              {formatNumber(focusedPoint.ordersCount)} سفارش
            </span>
          </div>
        )}
      </CardHeader>

      <CardContent className="pt-1 flex-1 flex flex-col justify-end">
        <div className="relative h-48 sm:h-52 flex items-end gap-2 sm:gap-3 pt-4 pb-1 border-b border-slate-200">
          {/* خطوط راهنمای افقی پس‌زمینه */}
          <div className="pointer-events-none absolute inset-x-0 top-4 bottom-1 flex flex-col justify-between">
            <div className="border-t border-dashed border-slate-200/80 w-full" />
            <div className="border-t border-dashed border-slate-200/80 w-full" />
            <div className="border-t border-dashed border-slate-200/80 w-full" />
          </div>

          {series.map((point, idx) => {
            const value = Number(point.revenue) || 0;
            const heightPercent =
              value > 0 ? Math.max(12, Math.round((value / maxRevenue) * 100)) : 4;
            const isActive = idx === activeIndex;

            return (
              <button
                key={point.key}
                type="button"
                onMouseEnter={() => setActiveIndex(idx)}
                onFocus={() => setActiveIndex(idx)}
                onClick={() => setActiveIndex(idx)}
                className="relative z-10 flex-1 h-full flex flex-col justify-end items-center group focus:outline-none"
                aria-label={`${point.label}: ${formatPrice(value)}`}
              >
                <div className="w-full max-w-[38px] h-full flex items-end justify-center">
                  <div
                    style={{ height: `${heightPercent}%` }}
                    className={cn(
                      "w-full rounded-t-md transition-all duration-200",
                      value === 0
                        ? "bg-slate-200/80 group-hover:bg-slate-300"
                        : isActive
                        ? "bg-accent shadow-sm"
                        : "bg-slate-800/85 group-hover:bg-accent/85"
                    )}
                  />
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 sm:gap-3 pt-2">
          {series.map((point, idx) => {
            const isActive = idx === activeIndex;
            return (
              <div
                key={`${point.key}-lbl`}
                className={cn(
                  "flex-1 text-center text-xs truncate tabular-nums",
                  isActive ? "font-semibold text-slate-900" : "font-medium text-slate-500"
                )}
              >
                {point.label}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
