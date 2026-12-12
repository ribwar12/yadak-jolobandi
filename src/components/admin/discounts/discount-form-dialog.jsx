"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { Loader2, Percent } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useCreateDiscount, useUpdateDiscount } from "@/hooks/queries/use-admin";
import { adminDiscountSchema } from "@/schemas/admin.schema";

function getDefaultValues(discount) {
  if (discount) {
    return {
      code: discount.code || "",
      title: discount.title || "",
      type: discount.type || "percent",
      value: discount.value ?? 10,
      maxDiscountAmount: discount.maxDiscountAmount ?? "",
      minOrderAmount: discount.minOrderAmount ?? 0,
      usageLimit: discount.usageLimit ?? "",
      expiresAt: discount.expiresAt ? discount.expiresAt.slice(0, 10) : "",
      isActive: discount.isActive !== false,
    };
  }
  return {
    code: "",
    title: "",
    type: "percent",
    value: 10,
    maxDiscountAmount: 500000,
    minOrderAmount: 1000000,
    usageLimit: 100,
    expiresAt: "",
    isActive: true,
  };
}

export function DiscountFormDialog({ open, onOpenChange, discount = null }) {
  const createDiscount = useCreateDiscount();
  const updateDiscount = useUpdateDiscount();
  const isEditing = Boolean(discount);

  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(adminDiscountSchema),
    defaultValues: getDefaultValues(discount),
  });

  useEffect(() => {
    if (open) {
      reset(getDefaultValues(discount));
    }
  }, [open, discount, reset]);

  const type = watch("type");

  const onSubmit = async (values) => {
    const payload = {
      ...values,
      expiresAt: values.expiresAt
        ? new Date(`${values.expiresAt}T23:59:59Z`).toISOString()
        : null,
    };

    if (isEditing) {
      await updateDiscount.mutateAsync({ id: discount.id, payload });
    } else {
      await createDiscount.mutateAsync(payload);
    }
    onOpenChange(false);
  };

  const isPending = createDiscount.isPending || updateDiscount.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Percent className="h-5 w-5 text-accent" />
            <span>{isEditing ? "ویرایش کد تخفیف" : "ایجاد کد تخفیف جدید"}</span>
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            شرایط تخفیف سبد خرید و محدودیت استفاده را مشخص کنید.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="disc-code">کد تخفیف (لاتین) *</Label>
              <Input
                id="disc-code"
                dir="ltr"
                {...register("code")}
                placeholder="YADAK10"
                className="font-mono uppercase text-left"
              />
              {errors.code && (
                <p className="text-xs font-semibold text-red-600">{errors.code.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="disc-title">عنوان تخفیف *</Label>
              <Input
                id="disc-title"
                {...register("title")}
                placeholder="مثلاً: تخفیف ویژه فصل"
              />
              {errors.title && (
                <p className="text-xs font-semibold text-red-600">
                  {errors.title.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>نوع تخفیف</Label>
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percent">درصدی (٪)</SelectItem>
                      <SelectItem value="fixed">مبلغ ثابت (تومان)</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="disc-value">
                {type === "percent" ? "درصد تخفیف (۱ تا ۹۰) *" : "مبلغ تخفیف (تومان) *"}
              </Label>
              <Input
                id="disc-value"
                dir="ltr"
                {...register("value")}
                className="font-mono text-left"
              />
              {errors.value && (
                <p className="text-xs font-semibold text-red-600">
                  {errors.value.message}
                </p>
              )}
            </div>

            {type === "percent" && (
              <div className="space-y-1.5">
                <Label htmlFor="disc-max">سقف مبلغ تخفیف (تومان - اختیاری)</Label>
                <Input
                  id="disc-max"
                  dir="ltr"
                  {...register("maxDiscountAmount")}
                  placeholder="خالی = بدون سقف"
                  className="font-mono text-left"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="disc-min">حداقل مبلغ سبد خرید (تومان)</Label>
              <Input
                id="disc-min"
                dir="ltr"
                {...register("minOrderAmount")}
                className="font-mono text-left"
              />
              {errors.minOrderAmount && (
                <p className="text-xs font-semibold text-red-600">
                  {errors.minOrderAmount.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="disc-limit">حداکثر تعداد کل استفاده (اختیاری)</Label>
              <Input
                id="disc-limit"
                dir="ltr"
                {...register("usageLimit")}
                placeholder="خالی = نامحدود"
                className="font-mono text-left"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="disc-exp">تاریخ انقضا (میلادی - اختیاری)</Label>
              <Input
                id="disc-exp"
                type="date"
                dir="ltr"
                {...register("expiresAt")}
                className="font-mono text-left"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <span className="text-sm font-bold text-slate-900">
              کد تخفیف فعال و قابل استفاده باشد
            </span>
            <Controller
              control={control}
              name="isActive"
              render={({ field }) => (
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              )}
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              انصراف
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="bg-accent hover:bg-orange-700 text-white text-sm font-bold"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
              {isEditing ? "ذخیره تغییرات" : "ثبت کد تخفیف"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
