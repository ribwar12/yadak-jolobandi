"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { Loader2, Plus, Trash2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { useCreateProduct, useUpdateProduct } from "@/hooks/queries/use-admin";
import { useBrands, useCars, useCategories } from "@/hooks/queries/use-catalog";
import { toEnglishDigits } from "@/lib/utils";
import { adminProductSchema } from "@/schemas/admin.schema";

const PRODUCT_IMAGE_PRESETS = [
  { label: "تصویر پیش‌فرض پک جلوبندی", value: "/images/products/suspension-pack.svg" },
  { label: "پک جلوبندی پژو ۲۰۶", value: "/images/products/pack-206.jpg" },
  { label: "پک جلوبندی ۴۰۵ و پارس", value: "/images/products/pack-405.jpg" },
  { label: "پک جلوبندی دنا و تیبا", value: "/images/products/pack-dena-tiba.jpg" },
  { label: "پک جلوبندی پراید", value: "/images/products/pack-pride.jpg" },
  { label: "کمک‌فنر و فنر لول", value: "/images/products/shock-absorber.svg" },
  { label: "طبق و بوش", value: "/images/products/control-arm.svg" },
  { label: "سیبک فرمان و طبق", value: "/images/products/ball-joint.svg" },
  { label: "قرقری و جعبه فرمان", value: "/images/products/tie-rod.svg" },
  { label: "میل موجگیر", value: "/images/products/sway-bar.svg" },
  { label: "توپی سرکمک و بلبرینگ", value: "/images/products/wheel-hub.svg" },
  { label: "سرپلوس", value: "/images/products/cv-joint.svg" },
];

function getDefaultValues(product, categories, brands) {
  if (product) {
    return {
      title: product.title || "",
      sku: product.sku || "",
      slug: product.slug || "",
      categoryId: product.categoryId || categories?.[0]?.id || "",
      brandId: product.brandId || brands?.[0]?.id || "",
      price: product.price ?? "",
      discountPrice: product.discountPrice ?? "",
      stock: product.stock ?? 0,
      position: product.position || "محور جلو",
      warranty: product.warranty || "۱۲ ماه ضمانت کتبی تعویض",
      imageUrl: product.images?.[0] || "/images/products/suspension-pack.svg",
      compatibleCarIds: product.compatibleCarIds || [],
      isBundle: Boolean(product.isBundle),
      bundleItems: Array.isArray(product.bundleItems) ? product.bundleItems : [],
      specifications: Array.isArray(product.specifications)
        ? product.specifications
        : [],
      isFeatured: Boolean(product.isFeatured),
      isActive: product.isActive !== false,
    };
  }

  return {
    title: "",
    sku: "",
    slug: "",
    categoryId: categories?.[0]?.id || "",
    brandId: brands?.[0]?.id || "",
    price: "",
    discountPrice: "",
    stock: 10,
    position: "محور جلو - هر دو سمت",
    warranty: "۱۲ ماه ضمانت کتبی تعویض",
    imageUrl: "/images/products/suspension-pack.svg",
    compatibleCarIds: [],
    isBundle: false,
    bundleItems: [],
    specifications: [{ label: "کیفیت ساخت", value: "درجه یک شرکتی" }],
    isFeatured: false,
    isActive: true,
  };
}

export function ProductFormDialog({ open, onOpenChange, product = null }) {
  const { data: categories } = useCategories();
  const { data: brands } = useBrands();
  const { data: carsData } = useCars();

  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();

  const isEditing = Boolean(product);
  const carFamilies = carsData?.families || [];

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(adminProductSchema),
    defaultValues: getDefaultValues(product, categories, brands),
  });

  useEffect(() => {
    if (open) {
      reset(getDefaultValues(product, categories, brands));
    }
  }, [open, product, categories, brands, reset]);

  const {
    fields: specFields,
    append: appendSpec,
    remove: removeSpec,
  } = useFieldArray({ control, name: "specifications" });

  const isBundle = watch("isBundle");
  const bundleItems = watch("bundleItems") || [];
  const compatibleCarIds = watch("compatibleCarIds") || [];
  const skuValue = watch("sku");
  const imageUrlValue = watch("imageUrl");

  const handleGenerateSlug = () => {
    const base = toEnglishDigits(skuValue || "yadak-part")
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    setValue("slug", base || `part-${Date.now()}`, { shouldValidate: true });
  };

  const toggleCarId = (carId) => {
    const next = compatibleCarIds.includes(carId)
      ? compatibleCarIds.filter((id) => id !== carId)
      : [...compatibleCarIds, carId];
    setValue("compatibleCarIds", next, { shouldValidate: true });
  };

  const toggleFamilyCars = (family) => {
    const modelIds = family.models.map((m) => m.id);
    const allSelected = modelIds.every((id) => compatibleCarIds.includes(id));
    const next = allSelected
      ? compatibleCarIds.filter((id) => !modelIds.includes(id))
      : [...new Set([...compatibleCarIds, ...modelIds])];
    setValue("compatibleCarIds", next, { shouldValidate: true });
  };

  const onSubmit = async (values) => {
    const payload = {
      title: values.title,
      sku: values.sku,
      slug: values.slug || values.sku,
      categoryId: values.categoryId,
      brandId: values.brandId,
      price: values.price,
      discountPrice: values.discountPrice,
      stock: values.stock,
      position: values.position,
      warranty: values.warranty,
      images: [values.imageUrl],
      compatibleCarIds: values.compatibleCarIds,
      isBundle: values.isBundle,
      bundleItems: values.isBundle ? values.bundleItems.filter(Boolean) : [],
      specifications: values.specifications.filter((s) => s.label && s.value),
      isFeatured: values.isFeatured,
      isActive: values.isActive,
    };

    if (isEditing) {
      await updateMutation.mutateAsync({ id: product.id, payload });
    } else {
      await createMutation.mutateAsync(payload);
    }
    onOpenChange(false);
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "ویرایش مشخصات قطعه" : "افزودن قطعه یا پک جدید"}
          </DialogTitle>
          <DialogDescription>
            اطلاعات فنی، قیمت، موجودی و خودروهای سازگار را وارد کنید.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="prod-title">عنوان قطعه یا پک *</Label>
              <Input
                id="prod-title"
                {...register("title")}
                placeholder="مثلاً: پک کامل جلوبندی پژو ۲۰۶ تیپ ۵ امیرنیا"
              />
              {errors.title && (
                <p className="text-xs text-red-600 font-semibold">{errors.title.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-sku">کد فنی (SKU) *</Label>
              <Input
                id="prod-sku"
                dir="ltr"
                {...register("sku")}
                placeholder="YDK-206-PACK-01"
                className="font-mono text-left"
              />
              {errors.sku && (
                <p className="text-xs text-red-600 font-semibold">{errors.sku.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-slug">نشانی یکتا (Slug)</Label>
              <div className="flex gap-1.5">
                <Input
                  id="prod-slug"
                  dir="ltr"
                  {...register("slug")}
                  placeholder="peugeot-206-pack"
                  className="font-mono text-left"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleGenerateSlug}
                  title="تولید خودکار از SKU"
                >
                  <Wand2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>دسته‌بندی *</Label>
              <Controller
                control={control}
                name="categoryId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="انتخاب دسته‌بندی" />
                    </SelectTrigger>
                    <SelectContent>
                      {(categories || []).map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.categoryId && (
                <p className="text-xs text-red-600 font-semibold">
                  {errors.categoryId.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>برند تولیدکننده *</Label>
              <Controller
                control={control}
                name="brandId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="انتخاب برند" />
                    </SelectTrigger>
                    <SelectContent>
                      {(brands || []).map((b) => (
                        <SelectItem key={b.id} value={b.id}>
                          {b.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.brandId && (
                <p className="text-xs text-red-600 font-semibold">{errors.brandId.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-price">قیمت اصلی (تومان) *</Label>
              <Input
                id="prod-price"
                dir="ltr"
                {...register("price")}
                className="font-mono text-left"
                placeholder="4850000"
              />
              {errors.price && (
                <p className="text-xs text-red-600 font-semibold">{errors.price.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-discount">قیمت با تخفیف (اختیاری - تومان)</Label>
              <Input
                id="prod-discount"
                dir="ltr"
                {...register("discountPrice")}
                className="font-mono text-left"
                placeholder="خالی = بدون تخفیف"
              />
              {errors.discountPrice && (
                <p className="text-xs text-red-600 font-semibold">
                  {errors.discountPrice.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-stock">موجودی انبار *</Label>
              <Input
                id="prod-stock"
                dir="ltr"
                {...register("stock")}
                className="font-mono text-left"
              />
              {errors.stock && (
                <p className="text-xs text-red-600 font-semibold">{errors.stock.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-position">موقعیت نصب روی خودرو *</Label>
              <Input
                id="prod-position"
                {...register("position")}
                placeholder="محور جلو - هر دو سمت"
              />
              {errors.position && (
                <p className="text-xs text-red-600 font-semibold">
                  {errors.position.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-warranty">شرایط ضمانت *</Label>
              <Input id="prod-warranty" {...register("warranty")} />
              {errors.warranty && (
                <p className="text-xs text-red-600 font-semibold">
                  {errors.warranty.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>تصویر آماده قطعه</Label>
              <Select
                value={
                  PRODUCT_IMAGE_PRESETS.some((p) => p.value === imageUrlValue)
                    ? imageUrlValue
                    : "custom"
                }
                onValueChange={(val) => {
                  if (val !== "custom") {
                    setValue("imageUrl", val, { shouldValidate: true });
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="انتخاب تصویر" />
                </SelectTrigger>
                <SelectContent>
                  {PRODUCT_IMAGE_PRESETS.map((preset) => (
                    <SelectItem key={preset.value} value={preset.value}>
                      {preset.label}
                    </SelectItem>
                  ))}
                  <SelectItem value="custom">مسیر دلخواه</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="prod-image-url">مسیر فایل یا آدرس تصویر *</Label>
              <div className="flex items-center gap-3">
                <img
                  src={imageUrlValue || "/images/products/suspension-pack.svg"}
                  alt="پیش‌نمایش"
                  className="h-10 w-10 rounded-lg border border-slate-200 bg-slate-50 object-contain p-1 shrink-0"
                />
                <Input
                  id="prod-image-url"
                  dir="ltr"
                  {...register("imageUrl")}
                  className="font-mono text-left"
                />
              </div>
              {errors.imageUrl && (
                <p className="text-xs text-red-600 font-semibold">
                  {errors.imageUrl.message}
                </p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-base font-black text-slate-900">
                ماتریس خودروهای سازگار *
              </Label>
              <span className="text-xs sm:text-sm font-bold text-slate-600">
                {compatibleCarIds.length} مدل انتخاب شده
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {carFamilies.map((fam) => {
                const famModelIds = fam.models.map((m) => m.id);
                const allFamSelected =
                  famModelIds.length > 0 &&
                  famModelIds.every((id) => compatibleCarIds.includes(id));

                return (
                  <div
                    key={fam.id}
                    className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-sm font-black text-slate-900">{fam.name}</span>
                      <button
                        type="button"
                        onClick={() => toggleFamilyCars(fam)}
                        className="text-xs font-bold text-accent hover:underline"
                      >
                        {allFamSelected ? "لغو همه" : "انتخاب خانواده"}
                      </button>
                    </div>
                    <div className="space-y-2">
                      {fam.models.map((model) => (
                        <label
                          key={model.id}
                          className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer"
                        >
                          <Checkbox
                            checked={compatibleCarIds.includes(model.id)}
                            onCheckedChange={() => toggleCarId(model.id)}
                          />
                          <span>{model.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            {errors.compatibleCarIds && (
              <p className="text-xs text-red-600 font-semibold">
                {errors.compatibleCarIds.message}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-base font-black text-slate-900">
                  این محصول یک «پک کامل جلوبندی» است
                </p>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  در صورت فعال بودن، فهرست اقلام داخل جعبه در صفحه محصول نمایش داده می‌شود.
                </p>
              </div>
              <Controller
                control={control}
                name="isBundle"
                render={({ field }) => (
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                )}
              />
            </div>

            {isBundle && (
              <div className="space-y-2.5 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-bold">اقلام تشکیل‌دهنده پک</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setValue("bundleItems", [...bundleItems, ""])}
                    className="h-9 text-xs sm:text-sm gap-1"
                  >
                    <Plus className="h-4 w-4" />
                    <span>افزودن قلم</span>
                  </Button>
                </div>

                {bundleItems.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <Input
                      value={item}
                      onChange={(e) => {
                        const next = [...bundleItems];
                        next[idx] = e.target.value;
                        setValue("bundleItems", next);
                      }}
                      placeholder="مثلاً: ۲ عدد طبق کامل چپ و راست"
                      className="text-sm"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        setValue(
                          "bundleItems",
                          bundleItems.filter((_, i) => i !== idx)
                        )
                      }
                      className="text-red-500 hover:text-red-700 shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-base font-black text-slate-900">
                جدول مشخصات فنی
              </Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => appendSpec({ label: "", value: "" })}
                className="h-9 text-xs sm:text-sm gap-1"
              >
                <Plus className="h-4 w-4" />
                <span>افزودن مشخصه</span>
              </Button>
            </div>

            {specFields.map((field, idx) => (
              <div key={field.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <Input
                  {...register(`specifications.${idx}.label`)}
                  placeholder="عنوان (مثلاً جنس بوش)"
                  className="sm:col-span-5 text-sm"
                />
                <Input
                  {...register(`specifications.${idx}.value`)}
                  placeholder="مقدار (مثلاً لاستیک ضدسایش EPDM)"
                  className="sm:col-span-6 text-sm"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeSpec(idx)}
                  className="sm:col-span-1 text-red-500 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5">
            <label className="flex items-center gap-2.5 text-sm font-bold text-slate-800 cursor-pointer">
              <Controller
                control={control}
                name="isActive"
                render={({ field }) => (
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                )}
              />
              <span>نمایش و فروش فعال در سایت</span>
            </label>

            <label className="flex items-center gap-2.5 text-sm font-bold text-slate-800 cursor-pointer">
              <Controller
                control={control}
                name="isFeatured"
                render={({ field }) => (
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                )}
              />
              <span>کالای منتخب (نمایش ویژه)</span>
            </label>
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
              className="bg-accent hover:bg-orange-700 text-white font-bold"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
              {isEditing ? "ذخیره تغییرات محصول" : "ثبت قطعه در کاتالوگ"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
