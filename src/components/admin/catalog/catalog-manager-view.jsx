"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { CarFront, Edit3, FolderTree, Loader2, Plus, ShieldCheck, Tag, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useCreateBrand,
  useCreateCar,
  useCreateCategory,
  useDeleteBrand,
  useDeleteCar,
  useDeleteCategory,
  useUpdateBrand,
  useUpdateCar,
  useUpdateCategory,
} from "@/hooks/queries/use-admin";
import { useBrands, useCars, useCategories } from "@/hooks/queries/use-catalog";
import { formatNumber } from "@/lib/utils";
import {
  adminBrandSchema,
  adminCarSchema,
  adminCategorySchema,
} from "@/schemas/admin.schema";

const CATEGORY_ICON_OPTIONS = [
  "Package",
  "ArrowUpDown",
  "GitCommitHorizontal",
  "Zap",
  "Disc",
  "MoveHorizontal",
  "CircleDot",
  "Wrench",
];

function CarFormDialog({ open, onOpenChange, families = [], car = null }) {
  const createCar = useCreateCar();
  const updateCar = useUpdateCar();
  const isEditing = Boolean(car);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(adminCarSchema),
    defaultValues: {
      familyId: car?.familyId || families?.[0]?.id || "",
      name: car?.name || "",
      slug: car?.slug || "",
      engine: car?.engine || "",
      years: car?.years || "",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        familyId: car?.familyId || families?.[0]?.id || "",
        name: car?.name || "",
        slug: car?.slug || "",
        engine: car?.engine || "",
        years: car?.years || "",
      });
    }
  }, [open, car, families, reset]);

  const onSubmit = async (values) => {
    if (isEditing) {
      await updateCar.mutateAsync({ id: car.id, payload: values });
    } else {
      await createCar.mutateAsync(values);
    }
    onOpenChange(false);
  };

  const isPending = createCar.isPending || updateCar.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "ویرایش مدل خودرو" : "افزودن مدل خودرو"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>خانواده خودرو *</Label>
            <Controller
              control={control}
              name="familyId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="انتخاب خانواده" />
                  </SelectTrigger>
                  <SelectContent>
                    {families.map((fam) => (
                      <SelectItem key={fam.id} value={fam.id}>
                        {fam.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.familyId && (
              <p className="text-xs text-red-600">{errors.familyId.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="car-name">نام مدل خودرو *</Label>
            <Input
              id="car-name"
              {...register("name")}
              placeholder="مثلاً: تارا دنده‌ای و اتوماتیک"
            />
            {errors.name && <p className="text-xs text-red-600">{errors.name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="car-slug">اسلاگ انگلیسی (اختیاری)</Label>
            <Input
              id="car-slug"
              dir="ltr"
              {...register("slug")}
              placeholder="tara-v1-v4"
              className="font-mono text-left"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="car-engine">موتور / پلتفرم *</Label>
            <Input
              id="car-engine"
              {...register("engine")}
              placeholder="موتور TU5P"
            />
            {errors.engine && (
              <p className="text-xs text-red-600">{errors.engine.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="car-years">بازه سال ساخت *</Label>
            <Input
              id="car-years"
              {...register("years")}
              placeholder="۱۴۰۰ تا ۱۴۰۴"
            />
            {errors.years && <p className="text-xs text-red-600">{errors.years.message}</p>}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              انصراف
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="bg-accent hover:bg-orange-700 text-white font-medium"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
              {isEditing ? "ذخیره تغییرات" : "ثبت مدل خودرو"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CategoryFormDialog({ open, onOpenChange, category = null }) {
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const isEditing = Boolean(category);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(adminCategorySchema),
    defaultValues: {
      name: category?.name || "",
      slug: category?.slug || "",
      description: category?.description || "",
      iconName: category?.iconName || "Package",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: category?.name || "",
        slug: category?.slug || "",
        description: category?.description || "",
        iconName: category?.iconName || "Package",
      });
    }
  }, [open, category, reset]);

  const onSubmit = async (values) => {
    if (isEditing) {
      await updateCategory.mutateAsync({ id: category.id, payload: values });
    } else {
      await createCategory.mutateAsync(values);
    }
    onOpenChange(false);
  };

  const isPending = createCategory.isPending || updateCategory.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "ویرایش دسته‌بندی" : "افزودن دسته‌بندی جدید"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="cat-name">نام دسته‌بندی *</Label>
            <Input id="cat-name" {...register("name")} placeholder="مثلاً: سیبک و طبق" />
            {errors.name && <p className="text-xs text-red-600">{errors.name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cat-slug">اسلاگ انگلیسی (اختیاری)</Label>
            <Input
              id="cat-slug"
              dir="ltr"
              {...register("slug")}
              placeholder="control-arms"
              className="font-mono text-left"
            />
          </div>

          <div className="space-y-1.5">
            <Label>آیکون دسته‌بندی</Label>
            <Controller
              control={control}
              name="iconName"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORY_ICON_OPTIONS.map((icon) => (
                      <SelectItem key={icon} value={icon}>
                        {icon}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cat-desc">توضیحات</Label>
            <Input id="cat-desc" {...register("description")} />
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              انصراف
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="bg-accent hover:bg-orange-700 text-white font-medium"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
              {isEditing ? "ذخیره تغییرات" : "ایجاد دسته‌بندی"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function BrandFormDialog({ open, onOpenChange, brand = null }) {
  const createBrand = useCreateBrand();
  const updateBrand = useUpdateBrand();
  const isEditing = Boolean(brand);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(adminBrandSchema),
    defaultValues: {
      name: brand?.name || "",
      slug: brand?.slug || "",
      country: brand?.country || "ایران",
      isOriginalCompany: Boolean(brand?.isOriginalCompany),
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: brand?.name || "",
        slug: brand?.slug || "",
        country: brand?.country || "ایران",
        isOriginalCompany: Boolean(brand?.isOriginalCompany),
      });
    }
  }, [open, brand, reset]);

  const onSubmit = async (values) => {
    if (isEditing) {
      await updateBrand.mutateAsync({ id: brand.id, payload: values });
    } else {
      await createBrand.mutateAsync(values);
    }
    onOpenChange(false);
  };

  const isPending = createBrand.isPending || updateBrand.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "ویرایش برند" : "افزودن برند تولیدکننده"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="brand-name">نام برند *</Label>
            <Input
              id="brand-name"
              {...register("name")}
              placeholder="مثلاً: امیرنیا (Amirnia)"
            />
            {errors.name && <p className="text-xs text-red-600">{errors.name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="brand-slug">اسلاگ انگلیسی (اختیاری)</Label>
            <Input
              id="brand-slug"
              dir="ltr"
              {...register("slug")}
              placeholder="amirnia"
              className="font-mono text-left"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="brand-country">مبدا و نوع تولید *</Label>
            <Input
              id="brand-country"
              {...register("country")}
              placeholder="ایران - صادراتی"
            />
            {errors.country && (
              <p className="text-xs text-red-600">{errors.country.message}</p>
            )}
          </div>

          <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
            <Controller
              control={control}
              name="isOriginalCompany"
              render={({ field }) => (
                <Checkbox
                  checked={field.value}
                  onCheckedChange={(v) => field.onChange(Boolean(v))}
                />
              )}
            />
            <span>برند شرکتی / OEM خط تولید</span>
          </label>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              انصراف
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="bg-accent hover:bg-orange-700 text-white font-medium"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
              {isEditing ? "ذخیره تغییرات" : "ثبت برند"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function CatalogManagerView() {
  const { data: carsData, isLoading: carsLoading } = useCars();
  const { data: categories, isLoading: catsLoading } = useCategories();
  const { data: brands, isLoading: brandsLoading } = useBrands();

  const deleteCar = useDeleteCar();
  const deleteCategory = useDeleteCategory();
  const deleteBrand = useDeleteBrand();

  const [carDialog, setCarDialog] = useState({ open: false, item: null });
  const [catDialog, setCatDialog] = useState({ open: false, item: null });
  const [brandDialog, setBrandDialog] = useState({ open: false, item: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const carFamilies = carsData?.families || [];

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.type === "car") {
        await deleteCar.mutateAsync(deleteTarget.item.id);
      } else if (deleteTarget.type === "category") {
        await deleteCategory.mutateAsync(deleteTarget.item.id);
      } else if (deleteTarget.type === "brand") {
        await deleteBrand.mutateAsync(deleteTarget.item.id);
      }
      setDeleteTarget(null);
    } catch {
      setDeleteTarget(null);
    }
  };

  const isDeleting =
    deleteCar.isPending || deleteCategory.isPending || deleteBrand.isPending;

  return (
    <div className="space-y-4">
      <Tabs defaultValue="cars" dir="rtl" className="space-y-4">
        <TabsList className="h-auto flex-wrap gap-1.5 bg-white border border-slate-200 p-1.5">
          <TabsTrigger value="cars" className="gap-1.5 text-sm px-4 py-2">
            <CarFront className="h-4 w-4" />
            <span>خودروها ({formatNumber(carsData?.cars?.length || 0)})</span>
          </TabsTrigger>
          <TabsTrigger value="categories" className="gap-1.5 text-sm px-4 py-2">
            <FolderTree className="h-4 w-4" />
            <span>دسته‌بندی قطعات ({formatNumber(categories?.length || 0)})</span>
          </TabsTrigger>
          <TabsTrigger value="brands" className="gap-1.5 text-sm px-4 py-2">
            <Tag className="h-4 w-4" />
            <span>برندهای تولیدکننده ({formatNumber(brands?.length || 0)})</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="cars" className="space-y-4">
          <div className="flex justify-end">
            <Button
              type="button"
              onClick={() => setCarDialog({ open: true, item: null })}
              className="h-10 bg-accent hover:bg-orange-700 text-white text-sm font-medium gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>افزودن مدل خودرو</span>
            </Button>
          </div>

          {carsLoading ? (
            <Skeleton className="h-64 w-full rounded-xl" />
          ) : (
            <div className="space-y-4">
              {carFamilies.map((fam) => (
                <Card key={fam.id} className="bg-white overflow-hidden">
                  <CardHeader className="flex flex-row items-center justify-between bg-slate-50 border-b border-slate-200 py-3.5 px-4">
                    <div>
                      <CardTitle className="text-base font-semibold text-slate-900">
                        {fam.name}
                      </CardTitle>
                      <p className="text-xs text-slate-500 mt-0.5">{fam.subtitle}</p>
                    </div>
                    <Badge variant="secondary" className="tabular-nums text-xs">
                      {formatNumber(fam.models?.length || 0)} مدل
                    </Badge>
                  </CardHeader>
                  <CardContent className="p-0">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>مدل خودرو</TableHead>
                          <TableHead>موتور / پلتفرم</TableHead>
                          <TableHead>بازه سال</TableHead>
                          <TableHead>قطعات سازگار</TableHead>
                          <TableHead className="text-left">عملیات</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {fam.models.map((car) => (
                          <TableRow key={car.id}>
                            <TableCell className="text-sm font-medium text-slate-900">
                              <div>{car.name}</div>
                              <div className="text-xs font-mono font-normal text-slate-400 mt-0.5">
                                {car.slug}
                              </div>
                            </TableCell>
                            <TableCell className="text-sm text-slate-600">
                              {car.engine}
                            </TableCell>
                            <TableCell className="text-sm text-slate-600">
                              {car.years}
                            </TableCell>
                            <TableCell className="text-sm font-medium tabular-nums">
                              {formatNumber(car.productCount || 0)} قطعه
                            </TableCell>
                            <TableCell className="text-left">
                              <div className="flex items-center justify-end gap-1.5">
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="outline"
                                  className="h-8 w-8"
                                  onClick={() => setCarDialog({ open: true, item: car })}
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="outline"
                                  className="h-8 w-8 text-red-600 hover:bg-red-50"
                                  onClick={() =>
                                    setDeleteTarget({ type: "car", item: car })
                                  }
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="categories" className="space-y-4">
          <div className="flex justify-end">
            <Button
              type="button"
              onClick={() => setCatDialog({ open: true, item: null })}
              className="h-10 bg-accent hover:bg-orange-700 text-white text-sm font-medium gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>افزودن دسته‌بندی جدید</span>
            </Button>
          </div>

          <Card className="bg-white overflow-hidden">
            {catsLoading ? (
              <div className="p-6">
                <Skeleton className="h-52 w-full rounded-xl" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>نام دسته‌بندی</TableHead>
                    <TableHead>توضیحات</TableHead>
                    <TableHead>تعداد کالا</TableHead>
                    <TableHead className="text-left">عملیات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(categories || []).map((cat) => (
                    <TableRow key={cat.id}>
                      <TableCell>
                        <div className="text-sm font-medium text-slate-900">{cat.name}</div>
                        <div className="text-xs font-mono text-slate-400 mt-0.5">
                          {cat.slug}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-slate-600 max-w-md">
                        {cat.description || "—"}
                      </TableCell>
                      <TableCell className="text-sm font-medium tabular-nums">
                        {formatNumber(cat.productCount || 0)} قطعه
                      </TableCell>
                      <TableCell className="text-left">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            className="h-8 w-8"
                            onClick={() => setCatDialog({ open: true, item: cat })}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            className="h-8 w-8 text-red-600 hover:bg-red-50"
                            onClick={() =>
                              setDeleteTarget({ type: "category", item: cat })
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="brands" className="space-y-4">
          <div className="flex justify-end">
            <Button
              type="button"
              onClick={() => setBrandDialog({ open: true, item: null })}
              className="h-10 bg-accent hover:bg-orange-700 text-white text-sm font-medium gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>افزودن برند جدید</span>
            </Button>
          </div>

          <Card className="bg-white overflow-hidden">
            {brandsLoading ? (
              <div className="p-6">
                <Skeleton className="h-52 w-full rounded-xl" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>نام برند</TableHead>
                    <TableHead>مبدا و نوع</TableHead>
                    <TableHead>اصالت شرکتی</TableHead>
                    <TableHead>تعداد کالا</TableHead>
                    <TableHead className="text-left">عملیات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(brands || []).map((brand) => (
                    <TableRow key={brand.id}>
                      <TableCell>
                        <div className="text-sm font-medium text-slate-900">
                          {brand.name}
                        </div>
                        <div className="text-xs font-mono text-slate-400 mt-0.5">
                          {brand.slug}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {brand.country}
                      </TableCell>
                      <TableCell>
                        {brand.isOriginalCompany ? (
                          <Badge variant="success" className="gap-1 text-xs">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>شرکتی / OEM</span>
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="text-xs">
                            تخصصی بازار
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-sm font-medium tabular-nums">
                        {formatNumber(brand.productCount || 0)} قطعه
                      </TableCell>
                      <TableCell className="text-left">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            className="h-8 w-8"
                            onClick={() => setBrandDialog({ open: true, item: brand })}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            className="h-8 w-8 text-red-600 hover:bg-red-50"
                            onClick={() =>
                              setDeleteTarget({ type: "brand", item: brand })
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      <CarFormDialog
        open={carDialog.open}
        onOpenChange={(open) => setCarDialog((s) => ({ ...s, open }))}
        families={carFamilies}
        car={carDialog.item}
      />

      <CategoryFormDialog
        open={catDialog.open}
        onOpenChange={(open) => setCatDialog((s) => ({ ...s, open }))}
        category={catDialog.item}
      />

      <BrandFormDialog
        open={brandDialog.open}
        onOpenChange={(open) => setBrandDialog((s) => ({ ...s, open }))}
        brand={brandDialog.item}
      />

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>تایید حذف آیتم کاتالوگ</DialogTitle>
            <DialogDescription className="pt-2">
              آیا از حذف «{deleteTarget?.item?.name}» مطمئن هستید؟ در صورت اتصال محصول به
              این مورد، امکان حذف وجود نخواهد داشت.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={isDeleting}
            >
              انصراف
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
            >
              {isDeleting && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
              حذف نهایی
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
