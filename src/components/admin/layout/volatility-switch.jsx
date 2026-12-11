"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useSiteSettings, useUpdateSiteSettings } from "@/hooks/queries/use-settings";
import { cn } from "@/lib/utils";

export function VolatilitySwitch() {
  const { data: settings, isLoading } = useSiteSettings();
  const updateSettings = useUpdateSiteSettings();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const isVolatilityActive = Boolean(settings?.priceUpdateMode);
  const nextState = !isVolatilityActive;

  const handleConfirmToggle = async () => {
    await updateSettings.mutateAsync({ priceUpdateMode: nextState });
    setConfirmOpen(false);
  };

  return (
    <>
      <div
        className={cn(
          "flex items-center gap-2.5 rounded-lg border px-3.5 py-2 transition-colors",
          isVolatilityActive
            ? "border-amber-300 bg-amber-50 text-amber-900"
            : "border-emerald-200 bg-emerald-50/70 text-emerald-900"
        )}
      >
        {isVolatilityActive ? (
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
        ) : (
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
        )}

        <div className="hidden md:flex flex-col leading-tight">
          <span className="text-xs font-bold text-slate-600">
            کلید نوسان شدید بازار
          </span>
          <span className="text-sm font-extrabold">
            {isVolatilityActive ? "سفارش آنلاین متوقف است" : "فروشگاه باز (عادی)"}
          </span>
        </div>

        <Switch
          checked={isVolatilityActive}
          disabled={isLoading || updateSettings.isPending}
          onCheckedChange={() => setConfirmOpen(true)}
          aria-label="تغییر وضعیت نوسان بازار"
          className={cn(
            isVolatilityActive && "data-[state=checked]:bg-amber-600"
          )}
        />
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle
                className={cn(
                  "h-5 w-5",
                  nextState ? "text-amber-600" : "text-emerald-600"
                )}
              />
              <span>
                {nextState
                  ? "فعال‌سازی حالت اضطراری نوسان بازار"
                  : "بازگشایی عادی ثبت سفارش آنلاین"}
              </span>
            </DialogTitle>
            <DialogDescription className="pt-2 text-sm leading-relaxed text-slate-600">
              {nextState
                ? "با فعال کردن این حالت، بنر هشدار نوسان قیمت در بالای کل سایت نمایش داده می‌شود و امکان ثبت سفارش آنلاین و پرداخت در فروشگاه تا زمان بروزرسانی نرخ‌ها مسدود خواهد شد."
                : "با غیرفعال کردن حالت نوسان بازار، بنر هشدار از سایت برداشته می‌شود و مشتریان می‌توانند بلافاصله با قیمت‌های فعلی سفارش آنلاین ثبت کنند."}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              disabled={updateSettings.isPending}
            >
              انصراف
            </Button>
            <Button
              type="button"
              onClick={handleConfirmToggle}
              disabled={updateSettings.isPending}
              className={cn(
                nextState
                  ? "bg-amber-600 hover:bg-amber-700 text-white"
                  : "bg-emerald-600 hover:bg-emerald-700 text-white"
              )}
            >
              {updateSettings.isPending && (
                <Loader2 className="h-4 w-4 animate-spin ml-2" />
              )}
              {nextState ? "بله، مسدودسازی سفارش آنلاین" : "بله، بازگشایی فروشگاه"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
