"use client";

import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CarFront,
  CheckCircle2,
  History,
  Package,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAdminHref } from "@/hooks/use-admin-host";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { formatPersianDate } from "@/lib/order-status";
import { cn, formatNumber } from "@/lib/utils";
import { useAuthStore } from "@/store/use-auth-store";

export function InsightsTabsWidget({
  lowStockProducts = [],
  salesByCarFamily = [],
  recentAuditLogs = [],
}) {
  const user = useAuthStore((s) => s.user);
  const adminHref = useAdminHref();
  const canViewAudit = hasAdminPermission(user, "audit:view");
  const canManagePricing = hasAdminPermission(user, "pricing:manage");

  const previewStock = lowStockProducts.slice(0, 5);
  const previewLogs = recentAuditLogs.slice(0, 5);

  return (
    <Card className="bg-white h-full flex flex-col">
      <Tabs defaultValue="stock" className="flex-1 flex flex-col">
        <CardHeader className="pb-3 border-b border-slate-100">
          <TabsList className="grid w-full grid-cols-3 h-10 bg-slate-100 p-1">
            <TabsTrigger
              value="stock"
              className="gap-1.5 text-xs font-medium data-[state=active]:text-slate-900"
            >
              <Package className="h-3.5 w-3.5 hidden sm:inline" />
              <span>کسری انبار</span>
              {lowStockProducts.length > 0 && (
                <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-800 tabular-nums">
                  {formatNumber(lowStockProducts.length)}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="cars"
              className="gap-1.5 text-xs font-medium data-[state=active]:text-slate-900"
            >
              <CarFront className="h-3.5 w-3.5 hidden sm:inline" />
              <span>سهم خودروها</span>
            </TabsTrigger>
            <TabsTrigger
              value="activity"
              className="gap-1.5 text-xs font-medium data-[state=active]:text-slate-900"
            >
              <History className="h-3.5 w-3.5 hidden sm:inline" />
              <span>فعالیت‌ها</span>
            </TabsTrigger>
          </TabsList>
        </CardHeader>

        <CardContent className="pt-4 flex-1 flex flex-col justify-between">
          <TabsContent
            value="stock"
            className="mt-0 flex-1 flex flex-col justify-between space-y-4"
          >
            {previewStock.length === 0 ? (
              <div className="flex items-center gap-2.5 rounded-xl bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                <span>موجودی تمام قطعات بالای آستانه هشدار است.</span>
              </div>
            ) : (
              <div className="space-y-2.5">
                {previewStock.map((item) => {
                  const isOut = item.stock <= 0;
                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-lg p-3",
                        isOut ? "bg-red-50" : "bg-amber-50"
                      )}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs font-mono text-slate-500">
                          {item.sku} • {item.brand?.name || "—"}
                        </p>
                      </div>
                      <Badge
                        variant={isOut ? "destructive" : "warning"}
                        className="shrink-0 tabular-nums gap-1 text-xs"
                      >
                        <AlertCircle className="h-3.5 w-3.5" />
                        {isOut ? "ناموجود" : `${formatNumber(item.stock)} عدد`}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}

            {canManagePricing && (
              <Button
                asChild
                variant="outline"
                className="w-full h-10 gap-1.5 text-sm font-medium"
              >
                <Link href={adminHref("/admin/inventory?stockStatus=critical")}>
                  <span>مدیریت موجودی در بخش انبار</span>
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </Button>
            )}
          </TabsContent>

          <TabsContent value="cars" className="mt-0 space-y-4">
            {salesByCarFamily.map((fam) => (
              <div key={fam.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                  <span className="font-medium text-slate-800 truncate">
                    {fam.name}
                  </span>
                  <span className="font-semibold text-slate-900 tabular-nums shrink-0">
                    {formatNumber(fam.sharePercent)}٪ ({formatNumber(fam.salesCount)})
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-accent transition-all"
                    style={{
                      width: `${Math.min(100, Math.max(4, fam.sharePercent))}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </TabsContent>

          <TabsContent
            value="activity"
            className="mt-0 flex-1 flex flex-col justify-between space-y-4"
          >
            {previewLogs.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-sm font-medium text-slate-500">
                هنوز فعالیتی ثبت نشده است.
              </div>
            ) : (
              <div className="space-y-2.5">
                {previewLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-1"
                  >
                    <p className="text-xs sm:text-sm font-medium text-slate-900 leading-snug">
                      {log.summary}
                    </p>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="truncate font-medium">
                        {log.adminName || "مدیر سیستم"}
                      </span>
                      <span className="shrink-0 tabular-nums">
                        {formatPersianDate(log.createdAt, false)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {canViewAudit && (
              <Button
                asChild
                variant="outline"
                className="w-full h-10 gap-1.5 text-sm font-medium"
              >
                <Link href={adminHref("/admin/audit-logs")}>
                  <span>مشاهده کامل لاگ فعالیت‌ها</span>
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </Button>
            )}
          </TabsContent>
        </CardContent>
      </Tabs>
    </Card>
  );
}
