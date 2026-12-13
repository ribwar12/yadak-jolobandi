"use client";

import { useState } from "react";
import { Copy, Edit3, Loader2, PackagePlus, Search, Star, Trash2 } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useAdminProducts,
  useDeleteProduct,
  useUpdateProduct,
} from "@/hooks/queries/use-admin";
import { useBrands, useCars, useCategories } from "@/hooks/queries/use-catalog";
import { cn, formatNumber, formatPrice } from "@/lib/utils";
import { ProductFormDialog } from "./product-form-dialog";

export function ProductsManagerView() {
  const [q, setQ] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [brandFilter, setBrandFilter] = useState("all");
  const [carFilter, setCarFilter] = useState("all");
  const [onlyBundles, setOnlyBundles] = useState(false);
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [duplicateProduct, setDuplicateProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data, isLoading } = useAdminProducts({
    q: q.trim() || undefined,
    category: categoryFilter !== "all" ? categoryFilter : undefined,
    brand: brandFilter !== "all" ? brandFilter : undefined,
    car: carFilter !== "all" ? carFilter : undefined,
    onlyBundles: onlyBundles ? "true" : undefined,
    page,
    pageSize: 15,
    sort: "newest",
  });

  const { data: categories } = useCategories();
  const { data: brands } = useBrands();
  const { data: carsData } = useCars();

  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  const products = data?.items || [];
  const totalPages = data?.totalPages || 1;
  const carFamilies = carsData?.families || [];

  const handleOpenCreate = () => {
    setEditingProduct(null);
    setDuplicateProduct(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (product) => {
    setDuplicateProduct(null);
    setEditingProduct(product);
    setFormOpen(true);
  };

  const handleOpenDuplicate = (product) => {
    setEditingProduct(null);
    setDuplicateProduct(product);
    setFormOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteProduct.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-600">
            مجموع {formatNumber(data?.total || 0)} قطعه و پک جلوبندی در کاتالوگ
          </p>
        </div>

        <Button
          type="button"
          onClick={handleOpenCreate}
          className="h-10 bg-accent hover:bg-orange-700 text-white text-sm font-medium gap-2 shrink-0"
        >
          <PackagePlus className="h-4 w-4" />
          <span>افزودن قطعه / پک جدید</span>
        </Button>
      </div>

      <Card className="bg-white p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="جستجو نام، کد SKU، برند..."
              className="pr-9 h-10 text-sm"
            />
          </div>

          <Select
            value={categoryFilter}
            onValueChange={(v) => {
              setCategoryFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-10 text-sm">
              <SelectValue placeholder="همه دسته‌ها" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه دسته‌بندی‌ها</SelectItem>
              {(categories || []).map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={brandFilter}
            onValueChange={(v) => {
              setBrandFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-10 text-sm">
              <SelectValue placeholder="همه برندها" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه برندها</SelectItem>
              {(brands || []).map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={carFilter}
            onValueChange={(v) => {
              setCarFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-10 text-sm">
              <SelectValue placeholder="همه خودروها" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه خانواده‌های خودرو</SelectItem>
              {carFamilies.map((f) => (
                <SelectItem key={f.id} value={f.id}>
                  {f.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between pt-1">
          <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer">
            <Switch
              checked={onlyBundles}
              onCheckedChange={(v) => {
                setOnlyBundles(v);
                setPage(1);
              }}
            />
            <span>نمایش فقط پک‌های کامل جلوبندی</span>
          </label>
        </div>
      </Card>

      <Card className="bg-white overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="محصولی یافت نشد"
              description="فیلترها را تغییر دهید یا یک قطعه جدید اضافه کنید."
              actionLabel="افزودن قطعه جدید"
              onAction={handleOpenCreate}
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>محصول و کد فنی</TableHead>
                <TableHead>دسته‌بندی و برند</TableHead>
                <TableHead>قیمت فروش</TableHead>
                <TableHead>موجودی</TableHead>
                <TableHead className="text-center">فعال</TableHead>
                <TableHead className="text-left">عملیات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product) => (
                <TableRow key={product.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <img
                        src={
                          product.images?.[0] || "/images/products/suspension-pack.svg"
                        }
                        alt={product.title}
                        className="h-11 w-11 rounded-lg border border-slate-200 bg-slate-50 object-contain p-1 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-medium text-slate-900 line-clamp-1 max-w-[280px]">
                            {product.title}
                          </span>
                          {product.isBundle && (
                            <Badge variant="accent" className="text-xs px-2 py-0">
                              پک کامل
                            </Badge>
                          )}
                          {product.isFeatured && (
                            <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                          )}
                        </div>
                        <p className="mt-1 text-xs font-mono text-slate-500">
                          {product.sku} • {formatNumber(product.compatibleCarIds?.length || 0)}{" "}
                          خودرو سازگار
                        </p>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="text-sm font-medium text-slate-800">
                      {product.category?.name || "—"}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {product.brand?.name || "—"}
                    </div>
                  </TableCell>

                  <TableCell className="tabular-nums whitespace-nowrap">
                    <div className="text-sm font-semibold text-slate-900">
                      {formatPrice(product.effectivePrice)}
                    </div>
                    {product.discountPercent > 0 && (
                      <div className="text-xs text-slate-400 line-through">
                        {formatPrice(product.price)}
                      </div>
                    )}
                  </TableCell>

                  <TableCell>
                    <Badge
                      variant={
                        product.stock <= 0
                          ? "destructive"
                          : product.stock <= 5
                          ? "warning"
                          : "success"
                      }
                      className="tabular-nums text-xs"
                    >
                      {product.stock <= 0
                        ? "ناموجود"
                        : `${formatNumber(product.stock)} عدد`}
                    </Badge>
                  </TableCell>

                  <TableCell className="text-center">
                    <Switch
                      checked={product.isActive !== false}
                      onCheckedChange={(checked) =>
                        updateProduct.mutate({
                          id: product.id,
                          payload: { isActive: checked },
                        })
                      }
                      aria-label={`وضعیت ${product.title}`}
                    />
                  </TableCell>

                  <TableCell className="text-left">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleOpenDuplicate(product)}
                        title="کپی و ایجاد محصول مشابه"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleOpenEdit(product)}
                        title="ویرایش"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className={cn(
                          "h-8 w-8 text-red-600 hover:bg-red-50 hover:text-red-700"
                        )}
                        onClick={() => setDeleteTarget(product)}
                        title="حذف"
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

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3.5 text-sm">
            <span className="text-slate-600 font-medium tabular-nums">
              صفحه {formatNumber(page)} از {formatNumber(totalPages)}
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                قبلی
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                بعدی
              </Button>
            </div>
          </div>
        )}
      </Card>

      <ProductFormDialog
        open={formOpen}
        onOpenChange={(nextOpen) => {
          setFormOpen(nextOpen);
          if (!nextOpen) {
            setEditingProduct(null);
            setDuplicateProduct(null);
          }
        }}
        product={editingProduct}
        duplicateFrom={duplicateProduct}
      />

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>حذف قطعه از کاتالوگ</DialogTitle>
            <DialogDescription className="pt-2">
              آیا از حذف «{deleteTarget?.title}» مطمئن هستید؟ این عملیات قابل بازگشت
              نیست.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleteProduct.isPending}
            >
              انصراف
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleteProduct.isPending}
            >
              {deleteProduct.isPending && (
                <Loader2 className="h-4 w-4 animate-spin ml-2" />
              )}
              حذف قطعه
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
