"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { Image as ImageIcon, Images, Loader2 } from "lucide-react";
import { MediaPickerDialog } from "@/components/admin/media/media-picker-dialog";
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
import { useCreateBanner, useUpdateBanner } from "@/hooks/queries/use-admin";
import { adminBannerSchema } from "@/schemas/admin.schema";

const BANNER_IMAGE_PRESETS = [
  { label: "بنر پک‌های کامل جلوبندی", value: "/images/banners/hero-bundles.jpg" },
  { label: "بنر کمک‌فنر و فنر لول", value: "/images/banners/hero-shocks.jpg" },
  { label: "بنر تعمیرگاه و خودرو روی جک", value: "/images/banners/hero-workshop.jpg" },
];

function getDefaultValues(banner, defaultOrder) {
  if (banner) {
    return {
      tag: banner.tag || "",
      title: banner.title || "",
      subtitle: banner.subtitle || "",
      ctaLabel: banner.ctaLabel || "",
      href: banner.href || "/products",
      image: banner.image || "/images/banners/hero-bundles.jpg",
      imageAlt: banner.imageAlt || "",
      sortOrder: banner.sortOrder ?? 1,
      isActive: banner.isActive !== false,
    };
  }

  return {
    tag: "فروش ویژه",
    title: "",
    subtitle: "",
    ctaLabel: "مشاهده محصولات",
    href: "/products",
    image: "/images/banners/hero-bundles.jpg",
    imageAlt: "",
    sortOrder: defaultOrder || 1,
    isActive: true,
  };
}

export function BannerFormDialog({
  open,
  onOpenChange,
  banner = null,
  nextOrder = 1,
}) {
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const createBanner = useCreateBanner();
  const updateBanner = useUpdateBanner();
  const isEditing = Boolean(banner);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(adminBannerSchema),
    defaultValues: getDefaultValues(banner, nextOrder),
  });

  useEffect(() => {
    if (open) {
      reset(getDefaultValues(banner, nextOrder));
    }
  }, [open, banner, nextOrder, reset]);

  const imageValue = watch("image");

  const onSubmit = async (values) => {
    if (isEditing) {
      await updateBanner.mutateAsync({ id: banner.id, payload: values });
    } else {
      await createBanner.mutateAsync(values);
    }
    onOpenChange(false);
  };

  const isPending = createBanner.isPending || updateBanner.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5 text-accent" />
            <span>{isEditing ? "ویرایش اسلاید بنر" : "افزودن بنر جدید صفحه اصلی"}</span>
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            تغییرات بلافاصله در اسلایدر بالای صفحه اصلی فروشگاه اعمال می‌شوند.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="ban-tag">برچسب بالای تیتر</Label>
              <Input
                id="ban-tag"
                {...register("tag")}
                placeholder="مثلاً: تضمین تطابق فنی"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ban-order">ترتیب نمایش *</Label>
              <Input
                id="ban-order"
                dir="ltr"
                {...register("sortOrder")}
                className="font-mono text-left"
              />
              {errors.sortOrder && (
                <p className="text-xs font-semibold text-red-600">
                  {errors.sortOrder.message}
                </p>
              )}
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="ban-title">تیتر اصلی بنر *</Label>
              <Input
                id="ban-title"
                {...register("title")}
                placeholder="مثلاً: پک‌های کامل تعمیر جلوبندی"
              />
              {errors.title && (
                <p className="text-xs font-semibold text-red-600">
                  {errors.title.message}
                </p>
              )}
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="ban-sub">زیرتیتر توضیحی</Label>
              <Input id="ban-sub" {...register("subtitle")} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ban-cta">متن دکمه *</Label>
              <Input id="ban-cta" {...register("ctaLabel")} />
              {errors.ctaLabel && (
                <p className="text-xs font-semibold text-red-600">
                  {errors.ctaLabel.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ban-href">لینک مقصد دکمه *</Label>
              <Input
                id="ban-href"
                dir="ltr"
                {...register("href")}
                className="font-mono text-left"
                placeholder="/products?onlyBundles=true"
              />
              {errors.href && (
                <p className="text-xs font-semibold text-red-600">{errors.href.message}</p>
              )}
            </div>

            <div className="sm:col-span-2 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label>تصویر پس‌زمینه بنر *</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setMediaPickerOpen(true)}
                  className="h-8 gap-1.5 text-xs font-bold"
                >
                  <Images className="h-4 w-4 text-accent" />
                  <span>انتخاب / آپلود از کتابخانه رسانه</span>
                </Button>
              </div>
              <Select
                value={
                  BANNER_IMAGE_PRESETS.some((p) => p.value === imageValue)
                    ? imageValue
                    : "custom"
                }
                onValueChange={(val) => {
                  if (val !== "custom") setValue("image", val, { shouldValidate: true });
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BANNER_IMAGE_PRESETS.map((preset) => (
                    <SelectItem key={preset.value} value={preset.value}>
                      {preset.label}
                    </SelectItem>
                  ))}
                  <SelectItem value="custom">مسیر یا فایل آپلودشده</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="ban-image">مسیر یا URL تصویر *</Label>
              <div className="flex items-center gap-3">
                {imageValue && (
                  <img
                    src={imageValue}
                    alt="پیش‌نمایش بنر"
                    className="h-10 w-16 rounded-lg border border-slate-200 bg-slate-100 object-cover shrink-0"
                  />
                )}
                <Input
                  id="ban-image"
                  dir="ltr"
                  {...register("image")}
                  className="font-mono text-left"
                />
              </div>
              {errors.image && (
                <p className="text-xs font-semibold text-red-600">
                  {errors.image.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <span className="text-sm font-bold text-slate-900">
              نمایش فعال در اسلایدر صفحه اصلی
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
              {isEditing ? "ذخیره تغییرات بنر" : "ثبت بنر جدید"}
            </Button>
          </DialogFooter>
        </form>

        <MediaPickerDialog
          open={mediaPickerOpen}
          onOpenChange={setMediaPickerOpen}
          mode="single"
          defaultFolder="banners"
          selectedUrls={imageValue ? [imageValue] : []}
          title="انتخاب تصویر بنر صفحه اصلی"
          onConfirm={(urls) => {
            if (urls?.[0]) {
              setValue("image", urls[0], { shouldValidate: true });
            }
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
