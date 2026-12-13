"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatNumber } from "@/lib/utils";

export function CarFamilySalesWidget({ families = [] }) {
  return (
    <Card className="bg-white">
      <CardHeader className="pb-3">
        <CardTitle className="text-base sm:text-lg font-semibold text-slate-900">
          سهم فروش قطعات بر اساس خانواده خودرو
        </CardTitle>
        <p className="text-xs sm:text-sm text-slate-500">
          توزیع تقاضا در پلتفرم‌های خودرویی موجود در کاتالوگ
        </p>
      </CardHeader>

      <CardContent className="space-y-4">
        {families.map((fam) => (
          <div key={fam.id} className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-slate-800">{fam.name}</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {formatNumber(fam.sharePercent)}٪ ({formatNumber(fam.salesCount)} فروش)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-accent transition-all"
                style={{ width: `${Math.min(100, Math.max(4, fam.sharePercent))}%` }}
              />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
