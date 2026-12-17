"use client";

import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import {
  Copy,
  FileSpreadsheet,
  Images,
  Loader2,
  Package,
  Plus,
  Search,
  Star,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import { MediaPickerDialog } from "@/components/admin/media/media-picker-dialog";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCreateProduct, useUpdateProduct } from "@/hooks/queries/use-admin";
import { useBrands, useCars, useCategories } from "@/hooks/queries/use-catalog";
import { cn, formatNumber, toEnglishDigits } from "@/lib/utils";
import { adminProductSchema } from "@/schemas/admin.schema";

function getDefaultValues(product, duplicateFrom, categories, brands) {
  const source = product || duplicateFrom;
  if (source) {
    const productImages =
      Array.isArray(source.images) && source.images.length > 0
        ? source.images.filter(Boolean)
        : ["/images/products/suspension-pack.svg"];
    const isDuplicate = !product && Boolean(duplicateFrom);

    return {
      title: isDuplicate ? `${source.title || ""} (کپی)`.trim() : source.title || "",
      sku: isDuplicate ? "" : source.sku || "",
      slug: isDuplicate ? "" : source.slug || "",
      categoryId: source.categoryId || categories?.[0]?.id || "",
      brandId: source.brandId || brands?.[0]?.id || "",
      price: source.price ?? "",
      discountPrice: source.discountPrice ?? "",
      stock: source.stock ?? 0,
      position: source.position || "محور جلو",
      warranty: source.warranty || "۱۲ ماه ضمانت کتبی تعویض",
      sizeOptions: Array.isArray(source.sizeOptions) ? [...source.sizeOptions] : [],
      images: productImages,
      compatibleCarIds: source.compatibleCarIds || [],
      isBundle: Boolean(source.isBundle),
      bundleItems: Array.isArray(source.bundleItems) ? [...source.bundleItems] : [],
      specifications: Array.isArray(source.specifications)
        ? source.specifications.map((s) => ({ ...s }))
        : [],
      isFeatured: isDuplicate ? false : Boolean(source.isFeatured),
      isActive: source.isActive !== false,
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
    sizeOptions: [],
    images: ["/images/products/suspension-pack.svg"],
    compatibleCarIds: [],
    isBundle: false,
    bundleItems: [],
    specifications: [{ label: "کیفیت ساخت", value: "درجه یک شرکتی" }],
    isFeatured: false,
    isActive: true,
  };
}

const BASIC_ERROR_FIELDS = [
  "title",
  "sku",
  "slug",
  "categoryId",
  "brandId",
  "price",
  "discountPrice",
  "stock",
];
const MEDIA_ERROR_FIELDS = ["images", "compatibleCarIds"];
const SPECS_ERROR_FIELDS = [
  "position",
  "warranty",
  "sizeOptions",
  "bundleItems",
  "specifications",
];

export function ProductFormDialog({
  open,
  onOpenChange,
  product = null,
  duplicateFrom = null,
}) {
  const { data: categories } = useCategories();
  const { data: brands } = useBrands();
  const { data: carsData } = useCars();

  const [activeTab, setActiveTab] = useState("basic");
  const [carSearch, setCarSearch] = useState("");
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [manualImageUrl, setManualImageUrl] = useState("");
  const [newSizeInput, setNewSizeInput] = useState("");

  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();

  const isEditing = Boolean(product);
  const isDuplicating = !isEditing && Boolean(duplicateFrom);
  const carFamilies = useMemo(() => carsData?.families || [], [carsData]);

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
    defaultValues: getDefaultValues(product, duplicateFrom, categories, brands),
  });

  useEffect(() => {
    if (open) {
      reset(getDefaultValues(product, duplicateFrom, categories, brands));
      setActiveTab("basic");
      setCarSearch("");
      setManualImageUrl("");
      setNewSizeInput("");
    }
  }, [open, product, duplicateFrom, categories, brands, reset]);

  const {
    fields: specFields,
    append: appendSpec,
    remove: removeSpec,
  } = useFieldArray({ control, name: "specifications" });

  const isBundle = watch("isBundle");
  const bundleItems = watch("bundleItems") || [];
  const compatibleCarIds = watch("compatibleCarIds") || [];
  const skuValue = watch("sku");
  const images = watch("images") || [];
  const sizeOptions = watch("sizeOptions") || [];

  const handleAddSizeOptions = (rawInput) => {
    const parts = toEnglishDigits(rawInput || "")
      .split(/[\s,،]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    const merged = Array.from(new Set([...sizeOptions, ...parts]));
    setValue("sizeOptions", merged, { shouldValidate: true, shouldDirty: true });
    setNewSizeInput("");
  };

  const handleRemoveSizeOption = (val) => {
    setValue(
      "sizeOptions",
      sizeOptions.filter((s) => s !== val),
      { shouldValidate: true, shouldDirty: true }
    );
  };

  const handleApplySportSpringSizes = () => {
    const presets = ["26", "28", "30", "32", "34", "36"];
    const merged = Array.from(new Set([...sizeOptions, ...presets]));
    setValue("sizeOptions", merged, { shouldValidate: true, shouldDirty: true });
  };

  const filteredCarFamilies = useMemo(() => {
    const query = carSearch.trim().toLowerCase();
    if (!query) return carFamilies;
    return carFamilies
      .map((fam) => {
        if (fam.name.toLowerCase().includes(query)) return fam;
        const matchedModels = (fam.models || []).filter((m) =>
          m.name.toLowerCase().includes(query)
        );
        return { ...fam, models: matchedModels };
      })
      .filter((fam) => fam.models.length > 0);
  }, [carFamilies, carSearch]);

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

  const hasBasicError = BASIC_ERROR_FIELDS.some((f) => Boolean(errors[f]));
  const hasMediaError = MEDIA_ERROR_FIELDS.some((f) => Boolean(errors[f]));
  const hasSpecsError = SPECS_ERROR_FIELDS.some((f) => Boolean(errors[f]));

  const handleInvalidSubmit = (formErrors) => {
    if (BASIC_ERROR_FIELDS.some((f) => Boolean(formErrors[f]))) {
      setActiveTab("basic");
      return;
    }
    if (MEDIA_ERROR_FIELDS.some((f) => Boolean(formErrors[f]))) {
      setActiveTab("media");
      return;
    }
    if (SPECS_ERROR_FIELDS.some((f) => Boolean(formErrors[f]))) {
      setActiveTab("specs");
    }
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
      sizeOptions: values.sizeOptions || [],
      images: values.images.filter(Boolean),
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
          <DialogTitle className="flex items-center gap-2">
            {isDuplicating ? (
              <Copy className="h-5 w-5 text-accent" />
            ) : (
              <Package className="h-5 w-5 text-accent" />
            )}
            <span>
              {isEditing
                ? "ویرایش مشخصات قطعه"
                : isDuplicating
                ? "ثبت محصول جدید از روی کپی"
                : "افزودن قطعه یا پک جدید"}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            مشخصات محصول در ۳ بخش دسته‌بندی شده است؛ پس از تکمیل می‌توانید از هر تب ثبت
            نهایی را بزنید.
          </DialogDescription>
        </DialogHeader>

        {isDuplicating && (
          <div className="flex items-center gap-2 rounded-xl bg-sky-50 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-sky-900">
            <Copy className="h-4 w-4 text-sky-600 shrink-0" />
            <span>
              تمام مشخصات، تصاویر و خودروهای سازگار کپی شدند. فقط عنوان و کد فنی (SKU)
              جدید را وارد کنید.
            </span>
          </div>
        )}

        <form
          onSubmit={handleSubmit(onSubmit, handleInvalidSubmit)}
          className="space-y-4"
        >
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3 h-11 bg-slate-100 p-1">
              <TabsTrigger
                value="basic"
                className="gap-1.5 text-xs sm:text-sm font-medium"
              >
                <Package className="h-4 w-4 hidden sm:inline" />
                <span>۱. اطلاعات و قیمت</span>
                {hasBasicError && (
                  <span className="h-2 w-2 rounded-full bg-red-600 shrink-0" />
                )}
              </TabsTrigger>
              <TabsTrigger
                value="media"
                className="gap-1.5 text-xs sm:text-sm font-medium"
              >
                <Images className="h-4 w-4 hidden sm:inline" />
                <span>۲. تصاویر و خودروها</span>
                {hasMediaError && (
                  <span className="h-2 w-2 rounded-full bg-red-600 shrink-0" />
                )}
              </TabsTrigger>
              <TabsTrigger
                value="specs"
                className="gap-1.5 text-xs sm:text-sm font-medium"
              >
                <FileSpreadsheet className="h-4 w-4 hidden sm:inline" />
                <span>۳. مشخصات و پک</span>
                {hasSpecsError && (
                  <span className="h-2 w-2 rounded-full bg-red-600 shrink-0" />
                )}
              </TabsTrigger>
            </TabsList>

            {/* تب ۱: اطلاعات و قیمت */}
            <TabsContent
              value="basic"
              forceMount
              className={cn(activeTab !== "basic" && "hidden", "space-y-4 mt-4")}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="prod-title">عنوان قطعه یا پک *</Label>
                  <Input
                    id="prod-title"
                    {...register("title")}
                    placeholder="مثلاً: پک کامل جلوبندی پژو ۲۰۶ تیپ ۵ امیرنیا"
                  />
                  {errors.title && (
                    <p className="text-xs text-red-600 font-medium">
                      {errors.title.message}
                    </p>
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
                    <p className="text-xs text-red-600 font-medium">
                      {errors.sku.message}
                    </p>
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
                    <p className="text-xs text-red-600 font-medium">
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
                    <p className="text-xs text-red-600 font-medium">
                      {errors.brandId.message}
                    </p>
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
                    <p className="text-xs text-red-600 font-medium">
                      {errors.price.message}
                    </p>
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
                    <p className="text-xs text-red-600 font-medium">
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
                    <p className="text-xs text-red-600 font-medium">
                      {errors.stock.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5">
                <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
                  <Controller
                    control={control}
                    name="isActive"
                    render={({ field }) => (
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    )}
                  />
                  <span>نمایش و فروش فعال در سایت</span>
                </label>

                <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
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
            </TabsContent>

            {/* تب ۲: تصاویر و خودروهای سازگار */}
            <TabsContent
              value="media"
              forceMount
              className={cn(activeTab !== "media" && "hidden", "space-y-4 mt-4")}
            >
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <Label className="text-sm sm:text-base font-semibold text-slate-900">
                      گالری تصاویر محصول *
                    </Label>
                    <p className="text-xs text-slate-500 mt-0.5">
                      تصویر اول به عنوان تصویر اصلی در کارت محصول نمایش داده می‌شود.
                    </p>
                  </div>

                  <Button
                    type="button"
                    onClick={() => setMediaPickerOpen(true)}
                    className="h-9 bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-medium gap-1.5 shrink-0"
                  >
                    <Images className="h-4 w-4 text-orange-400" />
                    <span>انتخاب / آپلود از کتابخانه رسانه</span>
                  </Button>
                </div>

                {images.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {images.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="relative rounded-xl border border-slate-200 bg-white overflow-hidden"
                      >
                        <div className="relative aspect-square bg-slate-50">
                          <img
                            src={url}
                            alt={`تصویر محصول ${idx + 1}`}
                            className="h-full w-full object-contain p-2"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setValue(
                                "images",
                                images.filter((_, i) => i !== idx),
                                { shouldValidate: true }
                              )
                            }
                            aria-label="حذف تصویر"
                            className="absolute top-1.5 left-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white shadow hover:bg-red-700"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="border-t border-slate-100 px-2 py-1.5 flex items-center justify-between">
                          {idx === 0 ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent">
                              <Star className="h-3 w-3 fill-accent" />
                              تصویر اصلی
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                const next = [url, ...images.filter((_, i) => i !== idx)];
                                setValue("images", next, { shouldValidate: true });
                              }}
                              className="text-xs font-medium text-slate-600 hover:text-accent"
                            >
                              اصلی شود
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <Input
                    value={manualImageUrl}
                    onChange={(e) => setManualImageUrl(e.target.value)}
                    dir="ltr"
                    placeholder="افزودن لینک مستقیم تصویر (اختیاری: /images/... یا https://...)"
                    className="font-mono text-left bg-white h-9 text-xs sm:text-sm"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const clean = manualImageUrl.trim();
                      if (!clean) return;
                      if (!images.includes(clean)) {
                        setValue("images", [...images, clean], { shouldValidate: true });
                      }
                      setManualImageUrl("");
                    }}
                    className="h-9 shrink-0 text-xs sm:text-sm font-medium"
                  >
                    افزودن لینک
                  </Button>
                </div>

                {errors.images && (
                  <p className="text-xs text-red-600 font-medium">
                    {errors.images.message}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <Label className="text-base font-semibold text-slate-900">
                      ماتریس خودروهای سازگار *
                    </Label>
                    <span className="mr-2 text-xs sm:text-sm font-medium text-slate-600 tabular-nums">
                      ({formatNumber(compatibleCarIds.length)} مدل انتخاب شده)
                    </span>
                  </div>

                  <div className="relative w-full sm:w-56">
                    <Search className="h-4 w-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
                    <Input
                      value={carSearch}
                      onChange={(e) => setCarSearch(e.target.value)}
                      placeholder="جستجوی مدل خودرو..."
                      className="h-9 pr-8 bg-white text-xs sm:text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredCarFamilies.map((fam) => {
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
                          <span className="text-sm font-semibold text-slate-900">
                            {fam.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleFamilyCars(fam)}
                            className="text-xs font-medium text-accent hover:underline"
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
                  <p className="text-xs text-red-600 font-medium">
                    {errors.compatibleCarIds.message}
                  </p>
                )}
              </div>
            </TabsContent>

            {/* تب ۳: مشخصات فنی و پک */}
            <TabsContent
              value="specs"
              forceMount
              className={cn(activeTab !== "specs" && "hidden", "space-y-4 mt-4")}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="prod-position">موقعیت نصب روی خودرو *</Label>
                  <Input
                    id="prod-position"
                    {...register("position")}
                    placeholder="محور جلو - هر دو سمت"
                  />
                  {errors.position && (
                    <p className="text-xs text-red-600 font-medium">
                      {errors.position.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="prod-warranty">شرایط ضمانت *</Label>
                  <Input id="prod-warranty" {...register("warranty")} />
                  {errors.warranty && (
                    <p className="text-xs text-red-600 font-medium">
                      {errors.warranty.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <Label
                      htmlFor="prod-size-input"
                      className="text-base font-semibold text-slate-900"
                    >
                      سایزهای قابل انتخاب (اختیاری — مخصوص فنر اسپرت و قطعات سایزدار)
                    </Label>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      در صورت تعریف سایز، خریدار پیش از افزودن به سبد خرید باید یکی از
                      سایزها را انتخاب کند.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleApplySportSpringSizes}
                      className="h-8 text-xs font-medium"
                    >
                      سایزهای رایج فنر اسپرت (۲۶ تا ۳۶)
                    </Button>
                    {sizeOptions.length > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setValue("sizeOptions", [], {
                            shouldValidate: true,
                            shouldDirty: true,
                          })
                        }
                        className="h-8 text-xs font-medium text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        پاک کردن همه
                      </Button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Input
                    id="prod-size-input"
                    dir="ltr"
                    value={newSizeInput}
                    onChange={(e) => setNewSizeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddSizeOptions(newSizeInput);
                      }
                    }}
                    placeholder="مثلاً: 26 یا 28, 30, 32"
                    className="font-mono text-left text-sm"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleAddSizeOptions(newSizeInput)}
                    className="h-10 px-4 text-xs sm:text-sm font-medium gap-1 shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    <span>افزودن</span>
                  </Button>
                </div>

                {sizeOptions.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {sizeOptions.map((size) => (
                      <span
                        key={size}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-700"
                      >
                        <span>سایز {formatNumber(Number(size)) || size}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSizeOption(size)}
                          aria-label={`حذف سایز ${size}`}
                          className="rounded p-0.5 hover:bg-orange-100 text-orange-700 transition-colors"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-base font-semibold text-slate-900">
                      این محصول یک «پک کامل جلوبندی» است
                    </p>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      در صورت فعال بودن، فهرست اقلام داخل جعبه در صفحه محصول نمایش داده
                      می‌شود.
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
                      <Label className="text-sm font-medium">اقلام تشکیل‌دهنده پک</Label>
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
                  <Label className="text-base font-semibold text-slate-900">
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
                  <div
                    key={field.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2"
                  >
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
            </TabsContent>
          </Tabs>

          <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-slate-100">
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
              className="bg-accent hover:bg-orange-700 text-white font-medium"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
              {isEditing ? "ذخیره تغییرات محصول" : "ثبت قطعه در کاتالوگ"}
            </Button>
          </DialogFooter>
        </form>

        <MediaPickerDialog
          open={mediaPickerOpen}
          onOpenChange={setMediaPickerOpen}
          mode="multiple"
          defaultFolder="products"
          selectedUrls={images}
          title="انتخاب یا آپلود تصاویر محصول"
          onConfirm={(urls) => setValue("images", urls, { shouldValidate: true })}
        />
      </DialogContent>
    </Dialog>
  );
}
