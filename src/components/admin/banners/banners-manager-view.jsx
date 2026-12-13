"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Image as ImageIcon,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  useAdminBanners,
  useDeleteBanner,
  useUpdateBanner,
} from "@/hooks/queries/use-admin";
import { formatNumber } from "@/lib/utils";
import { BannerFormDialog } from "./banner-form-dialog";

export function BannersManagerView() {
  const { data, isLoading } = useAdminBanners();
  const updateBanner = useUpdateBanner();
  const deleteBanner = useDeleteBanner();

  const [dialogState, setDialogState] = useState({ open: false, item: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const banners = data?.items || [];

  const handleMove = async (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= banners.length) return;
    const current = banners[index];
    const swapWith = banners[targetIdx];

    await updateBanner.mutateAsync({
      id: current.id,
      payload: { sortOrder: swapWith.sortOrder },
    });
    await updateBanner.mutateAsync({
      id: swapWith.id,
      payload: { sortOrder: current.sortOrder },
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteBanner.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-600">
          اسلایدهای فعال به ترتیب از شماره کوچک‌تر به بزرگ‌تر در بنر اصلی صفحه اول نمایش
          داده می‌شوند.
        </p>

        <Button
          type="button"
          onClick={() => setDialogState({ open: true, item: null })}
          className="h-10 bg-accent hover:bg-orange-700 text-white text-sm font-medium gap-1.5 shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>افزودن بنر جدید</span>
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full rounded-xl" />
          ))}
        </div>
      ) : banners.length === 0 ? (
        <Card className="bg-white p-8">
          <EmptyState
            icon={ImageIcon}
            title="هیچ بنری تعریف نشده است"
            description="اولین اسلاید بنر صفحه اصلی فروشگاه را اضافه کنید."
            actionLabel="افزودن بنر جدید"
            onAction={() => setDialogState({ open: true, item: null })}
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {banners.map((banner, idx) => (
            <Card key={banner.id} className="bg-white overflow-hidden">
              <div className="grid grid-cols-1 md:grid-cols-12">
                <div className="md:col-span-4 relative bg-slate-900 min-h-[160px]">
                  <img
                    src={banner.image}
                    alt={banner.title}
                    className="h-full w-full object-cover opacity-85"
                  />
                  <div className="absolute top-3 right-3">
                    <Badge className="bg-slate-900/90 text-white border border-slate-700 text-xs tabular-nums">
                      ترتیب #{formatNumber(banner.sortOrder)}
                    </Badge>
                  </div>
                </div>

                <div className="md:col-span-8 p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {banner.tag ? (
                        <Badge variant="accent" className="text-xs">
                          {banner.tag}
                        </Badge>
                      ) : (
                        <span />
                      )}
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-slate-600">
                          {banner.isActive !== false ? "فعال در سایت" : "پیش‌نویس / مخفی"}
                        </span>
                        <Switch
                          checked={banner.isActive !== false}
                          onCheckedChange={(checked) =>
                            updateBanner.mutate({
                              id: banner.id,
                              payload: { isActive: checked },
                            })
                          }
                        />
                      </div>
                    </div>

                    <h3 className="text-base sm:text-lg font-semibold text-slate-900">
                      {banner.title}
                    </h3>
                    {banner.subtitle && (
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {banner.subtitle}
                      </p>
                    )}
                    <div className="text-xs text-slate-500 pt-1">
                      دکمه: <strong className="text-slate-800">{banner.ctaLabel}</strong>{" "}
                      • مقصد:{" "}
                      <span dir="ltr" className="font-mono text-slate-700">
                        {banner.href}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={idx === 0 || updateBanner.isPending}
                        onClick={() => handleMove(idx, -1)}
                        className="h-9 gap-1 text-xs font-medium"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                        <span>بالاتر</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={idx === banners.length - 1 || updateBanner.isPending}
                        onClick={() => handleMove(idx, 1)}
                        className="h-9 gap-1 text-xs font-medium"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                        <span>پایین‌تر</span>
                      </Button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setDialogState({ open: true, item: banner })}
                        className="h-9 gap-1.5 text-xs sm:text-sm font-medium"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>ویرایش</span>
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        onClick={() => setDeleteTarget(banner)}
                        className="h-9 w-9 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <BannerFormDialog
        open={dialogState.open}
        onOpenChange={(open) => setDialogState((s) => ({ ...s, open }))}
        banner={dialogState.item}
        nextOrder={banners.length + 1}
      />

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>حذف بنر صفحه اصلی</DialogTitle>
            <DialogDescription className="pt-2 text-sm">
              آیا از حذف بنر «{deleteTarget?.title}» مطمئن هستید؟
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleteBanner.isPending}
            >
              انصراف
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleteBanner.isPending}
            >
              {deleteBanner.isPending && (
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
