"use client";

import { useState } from "react";
import {
  Edit3,
  Eraser,
  Loader2,
  Percent,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  useAdminDiscounts,
  useApplyCampaignDiscount,
  useDeleteDiscount,
  useUpdateDiscount,
} from "@/hooks/queries/use-admin";
import { useBrands, useCategories } from "@/hooks/queries/use-catalog";
import { formatPersianDate } from "@/lib/order-status";
import { formatNumber, formatPrice, toEnglishDigits } from "@/lib/utils";
import { DiscountFormDialog } from "./discount-form-dialog";

export function DiscountsManagerView() {
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dialogState, setDialogState] = useState({ open: false, item: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [campCategoryId, setCampCategoryId] = useState("all");
  const [campBrandId, setCampBrandId] = useState("all");
  const [campPercent, setCampPercent] = useState("10");

  const { data, isLoading } = useAdminDiscounts({
    q: q.trim() || undefined,
    status: statusFilter !== "all" ? statusFilter : undefined,
  });
  const { data: categories } = useCategories();
  const { data: brands } = useBrands();

  const updateDiscount = useUpdateDiscount();
  const deleteDiscount = useDeleteDiscount();
  const applyCampaign = useApplyCampaignDiscount();

  const discounts = data?.items || [];

  const handleCampaignSubmit = (mode) => {
    const percentNum = Number(toEnglishDigits(campPercent));
    applyCampaign.mutate({
      mode,
      categoryId: campCategoryId,
      brandId: campBrandId,
      percent: mode === "apply" ? percentNum : undefined,
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteDiscount.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      <Card className="bg-white border-orange-200">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg font-black text-slate-900">
            <Sparkles className="h-5 w-5 text-accent" />
            <span>کمپین تخفیف گروهی روی دسته‌بندی یا برند</span>
          </CardTitle>
          <p className="text-xs sm:text-sm text-slate-500">
            با یک کلیک روی تمام کالاهای یک دسته یا برند تخفیف درصدی اعمال کنید (یا تخفیف
            محصولات را پاک کنید).
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">دسته‌بندی هدف</Label>
              <Select value={campCategoryId} onValueChange={setCampCategoryId}>
                <SelectTrigger className="h-10 text-sm">
                  <SelectValue />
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
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">برند هدف</Label>
              <Select value={campBrandId} onValueChange={setCampBrandId}>
                <SelectTrigger className="h-10 text-sm">
                  <SelectValue />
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
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="camp-percent" className="text-xs font-bold">
                درصد تخفیف (٪)
              </Label>
              <Input
                id="camp-percent"
                dir="ltr"
                value={campPercent}
                onChange={(e) => setCampPercent(e.target.value)}
                className="h-10 font-mono text-left text-sm"
                placeholder="10"
              />
            </div>

            <Button
              type="button"
              onClick={() => handleCampaignSubmit("apply")}
              disabled={applyCampaign.isPending}
              className="h-10 bg-accent hover:bg-orange-700 text-white text-sm font-bold gap-1.5"
            >
              {applyCampaign.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Percent className="h-4 w-4" />
              )}
              <span>اعمال تخفیف کمپین</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => handleCampaignSubmit("clear")}
              disabled={applyCampaign.isPending}
              className="h-10 text-sm font-bold gap-1.5 text-slate-700"
            >
              <Eraser className="h-4 w-4" />
              <span>حذف تخفیف‌های این دسته</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="جستجوی کد تخفیف یا عنوان..."
                className="pr-9 h-10 text-sm"
              />
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-10 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">همه کدهای تخفیف</SelectItem>
                <SelectItem value="active">فقط کدهای فعال</SelectItem>
                <SelectItem value="inactive">فقط غیرفعال</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            type="button"
            onClick={() => setDialogState({ open: true, item: null })}
            className="h-10 bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold gap-1.5 shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>ساخت کد تخفیف جدید</span>
          </Button>
        </div>
      </Card>

      <Card className="bg-white overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        ) : discounts.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Percent}
              title="کد تخفیفی یافت نشد"
              description="یک کد تخفیف جدید برای مشتریان یا همکاران تعریف کنید."
              actionLabel="ساخت کد تخفیف جدید"
              onAction={() => setDialogState({ open: true, item: null })}
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>کد و عنوان</TableHead>
                <TableHead>مقدار تخفیف</TableHead>
                <TableHead>حداقل خرید / سقف</TableHead>
                <TableHead>میزان مصرف</TableHead>
                <TableHead>انقضا</TableHead>
                <TableHead className="text-center">فعال</TableHead>
                <TableHead className="text-left">عملیات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {discounts.map((disc) => (
                <TableRow key={disc.id}>
                  <TableCell>
                    <Badge variant="accent" className="font-mono text-xs font-black">
                      {disc.code}
                    </Badge>
                    <div className="mt-1 text-sm font-bold text-slate-900">
                      {disc.title}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm font-extrabold text-slate-900 tabular-nums">
                    {disc.type === "percent"
                      ? `${formatNumber(disc.value)}٪`
                      : formatPrice(disc.value)}
                  </TableCell>
                  <TableCell className="text-xs text-slate-600 tabular-nums space-y-0.5">
                    <div>حداقل: {formatPrice(disc.minOrderAmount || 0)}</div>
                    {disc.type === "percent" && (
                      <div>
                        سقف:{" "}
                        {disc.maxDiscountAmount
                          ? formatPrice(disc.maxDiscountAmount)
                          : "نامحدود"}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-sm font-bold tabular-nums">
                    {formatNumber(disc.usedCount || 0)}
                    {disc.usageLimit ? ` / ${formatNumber(disc.usageLimit)}` : " / نامحدود"}
                  </TableCell>
                  <TableCell className="text-xs text-slate-600">
                    {disc.expiresAt ? formatPersianDate(disc.expiresAt, false) : "بدون انقضا"}
                  </TableCell>
                  <TableCell className="text-center">
                    <Switch
                      checked={disc.isActive !== false}
                      onCheckedChange={(checked) =>
                        updateDiscount.mutate({
                          id: disc.id,
                          payload: { isActive: checked },
                        })
                      }
                    />
                  </TableCell>
                  <TableCell className="text-left">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        className="h-8 w-8"
                        onClick={() => setDialogState({ open: true, item: disc })}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        className="h-8 w-8 text-red-600 hover:bg-red-50"
                        onClick={() => setDeleteTarget(disc)}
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

      <DiscountFormDialog
        open={dialogState.open}
        onOpenChange={(open) => setDialogState((s) => ({ ...s, open }))}
        discount={dialogState.item}
      />

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>حذف کد تخفیف</DialogTitle>
            <DialogDescription className="pt-2 text-sm">
              آیا از حذف کد تخفیف «{deleteTarget?.code}» مطمئن هستید؟
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleteDiscount.isPending}
            >
              انصراف
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleteDiscount.isPending}
            >
              {deleteDiscount.isPending && (
                <Loader2 className="h-4 w-4 animate-spin ml-2" />
              )}
              حذف نهایی
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
