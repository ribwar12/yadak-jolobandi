"use client";

import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn, formatNumber } from "@/lib/utils";

export function LowStockWidget({ products = [] }) {
  return (
    <Card className="bg-white">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div>
          <CardTitle className="text-base sm:text-lg font-black text-slate-900">
            کسری و هشدار انبار
          </CardTitle>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">قطعات با موجودی ۵ عدد و کمتر</p>
        </div>
        {products.length > 0 && (
          <Badge variant="warning" className="tabular-nums text-xs">
            {formatNumber(products.length)} مورد
          </Badge>
        )}
      </CardHeader>

      <CardContent className="space-y-3">
        {products.length === 0 ? (
          <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>موجودی تمام قطعات بالای آستانه هشدار است.</span>
          </div>
        ) : (
          <div className="space-y-2.5">
            {products.map((item) => {
              const isOut = item.stock <= 0;
              return (
                <div
                  key={item.id}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-lg border p-3.5",
                    isOut
                      ? "border-red-200 bg-red-50/70"
                      : "border-amber-200 bg-amber-50/60"
                  )}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs font-mono text-slate-500">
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

        <Button asChild variant="outline" className="w-full h-10 gap-1.5 text-sm font-bold">
          <Link href="/admin/quick-pricing?stockStatus=critical">
            <span>مدیریت موجودی در میز قیمت‌گذاری</span>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
