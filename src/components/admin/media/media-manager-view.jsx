"use client";

import { useState } from "react";
import {
  Copy,
  Edit3,
  FolderOpen,
  HardDrive,
  Images,
  Loader2,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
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
  useAdminMedia,
  useDeleteMedia,
  useUpdateMedia,
} from "@/hooks/queries/use-admin";
import { formatFileSize } from "@/lib/image-upload";
import { cn, formatNumber } from "@/lib/utils";
import {
  getMediaFolderLabel,
  MEDIA_FOLDERS,
  MediaUploadDropzone,
} from "./media-upload-dropzone";

const FOLDER_FILTERS = [
  { value: "all", label: "همه فایل‌ها" },
  ...MEDIA_FOLDERS,
];

export function MediaManagerView() {
  const [folderFilter, setFolderFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ title: "", alt: "", folder: "products" });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data, isLoading } = useAdminMedia({
    folder: folderFilter,
    q: searchTerm,
  });
  const updateMedia = useUpdateMedia();
  const deleteMedia = useDeleteMedia();

  const items = data?.items || [];
  const folderCounts = data?.folderCounts || {};
  const totalSizeBytes = data?.totalSizeBytes || 0;

  const openEditDialog = (item) => {
    setEditTarget(item);
    setEditForm({
      title: item.title || "",
      alt: item.alt || "",
      folder: item.folder || "products",
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    if (!editForm.title.trim()) {
      toast.error("عنوان تصویر نمی‌تواند خالی باشد");
      return;
    }
    await updateMedia.mutateAsync({
      id: editTarget.id,
      payload: {
        title: editForm.title.trim(),
        alt: editForm.alt.trim(),
        folder: editForm.folder,
      },
    });
    setEditTarget(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMedia.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
    } catch {
      setDeleteTarget(null);
    }
  };

  const handleCopyUrl = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("آدرس تصویر در کلیپ‌بورد کپی شد");
    } catch {
      toast.info("آدرس تصویر آماده است");
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-white p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">تعداد کل فایل‌ها</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              {formatNumber(folderCounts.all || 0)} تصویر
            </p>
          </div>
          <div className="h-11 w-11 rounded-xl bg-orange-50 text-accent flex items-center justify-center">
            <Images className="h-5 w-5" />
          </div>
        </Card>

        <Card className="bg-white p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">تصاویر محصولات</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              {formatNumber(folderCounts.products || 0)} فایل
            </p>
          </div>
          <div className="h-11 w-11 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
            <FolderOpen className="h-5 w-5" />
          </div>
        </Card>

        <Card className="bg-white p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">حجم کل کتابخانه</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              {formatFileSize(totalSizeBytes)}
            </p>
          </div>
          <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <HardDrive className="h-5 w-5" />
          </div>
        </Card>
      </div>

      <Card className="bg-white p-5">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-900">آپلود تصویر جدید</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            تصاویر آپلودشده در کتابخانه ذخیره می‌شوند و بلافاصله در فرم افزودن یا ویرایش
            محصولات، بنرها و مقالات قابل انتخاب هستند.
          </p>
        </div>

        <MediaUploadDropzone
          defaultFolder={folderFilter !== "all" ? folderFilter : "products"}
        />
      </Card>

      <Card className="bg-white p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {FOLDER_FILTERS.map((f) => {
              const active = folderFilter === f.value;
              const count = folderCounts[f.value] ?? 0;
              return (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setFolderFilter(f.value)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors",
                    active
                      ? "border-transparent bg-orange-50 text-accent"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  )}
                >
                  <span>{f.label}</span>
                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600 tabular-nums">
                    {formatNumber(count)}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="h-4 w-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="جستجو بر اساس عنوان یا نام فایل..."
              className="pr-9 h-10 bg-slate-50"
            />
          </div>
        </div>
      </Card>

      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, idx) => (
            <Skeleton key={idx} className="h-64 w-full rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="bg-white p-8">
          <EmptyState
            icon={Images}
            title="تصویری یافت نشد"
            description="فیلتر پوشه را تغییر دهید یا یک تصویر جدید در کادر بالا آپلود کنید."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {items.map((item) => {
            const isSvg =
              item.mimeType === "image/svg+xml" || (item.url || "").endsWith(".svg");
            return (
              <Card
                key={item.id}
                className="bg-white overflow-hidden flex flex-col justify-between border-slate-200 hover:border-slate-300 transition-colors"
              >
                <div>
                  <div
                    className={cn(
                      "relative aspect-square w-full border-b border-slate-100 overflow-hidden",
                      isSvg ? "bg-slate-50 p-5" : "bg-slate-100"
                    )}
                  >
                    <img
                      src={item.url}
                      alt={item.alt || item.title}
                      className={cn(
                        "h-full w-full",
                        isSvg ? "object-contain" : "object-cover"
                      )}
                    />
                    <div className="absolute top-2 right-2 flex items-center gap-1">
                      <Badge className="bg-slate-900/85 text-white border-none text-xs">
                        {getMediaFolderLabel(item.folder)}
                      </Badge>
                    </div>
                    {item.usageCount > 0 && (
                      <div className="absolute bottom-2 right-2">
                        <Badge
                          variant="success"
                          className="text-xs shadow-sm tabular-nums"
                        >
                          در {formatNumber(item.usageCount)} مورد
                        </Badge>
                      </div>
                    )}
                  </div>

                  <div className="p-3 space-y-1">
                    <p
                      className="text-sm font-medium text-slate-900 truncate"
                      title={item.title}
                    >
                      {item.title}
                    </p>
                    <p
                      dir="ltr"
                      className="text-xs font-mono text-slate-500 truncate text-right"
                      title={item.fileName}
                    >
                      {item.fileName}
                    </p>
                    <div className="flex items-center justify-between text-xs text-slate-500 pt-1 tabular-nums">
                      <span>{formatFileSize(item.size)}</span>
                      {item.width > 0 && item.height > 0 && (
                        <span dir="ltr">
                          {item.width}×{item.height}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 px-2.5 py-2 flex items-center justify-between gap-1 bg-slate-50/60">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCopyUrl(item.url)}
                    className="h-8 px-2 text-xs font-medium text-slate-600 hover:text-slate-900 gap-1"
                    title="کپی آدرس تصویر"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>کپی</span>
                  </Button>

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => openEditDialog(item)}
                      className="h-8 w-8 text-slate-600 hover:text-slate-900"
                      title="ویرایش مشخصات"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteTarget(item)}
                      className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                      title="حذف تصویر"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={Boolean(editTarget)} onOpenChange={(v) => !v && setEditTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>ویرایش مشخصات تصویر</DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              عنوان، متن جایگزین (Alt) برای سئو و پوشه دسته‌بندی را ویرایش کنید.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="space-y-4">
            {editTarget && (
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <img
                  src={editTarget.url}
                  alt={editTarget.title}
                  className="h-14 w-14 rounded-lg border border-slate-200 bg-white object-contain p-1 shrink-0"
                />
                <div className="min-w-0">
                  <p dir="ltr" className="text-xs font-mono text-slate-700 truncate">
                    {editTarget.fileName}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {formatFileSize(editTarget.size)}
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="edit-med-title">عنوان تصویر *</Label>
              <Input
                id="edit-med-title"
                value={editForm.title}
                onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-med-alt">متن جایگزین سئو (Alt)</Label>
              <Input
                id="edit-med-alt"
                value={editForm.alt}
                onChange={(e) => setEditForm((p) => ({ ...p, alt: e.target.value }))}
                placeholder="توضیح تصویر برای موتورهای جستجو"
              />
            </div>

            <div className="space-y-1.5">
              <Label>پوشه</Label>
              <Select
                value={editForm.folder}
                onValueChange={(val) => setEditForm((p) => ({ ...p, folder: val }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MEDIA_FOLDERS.map((f) => (
                    <SelectItem key={f.value} value={f.value}>
                      {f.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditTarget(null)}
                disabled={updateMedia.isPending}
              >
                انصراف
              </Button>
              <Button
                type="submit"
                disabled={updateMedia.isPending}
                className="bg-accent hover:bg-orange-700 text-white font-medium"
              >
                {updateMedia.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin ml-2" />
                )}
                ذخیره تغییرات
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleteTarget)} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>حذف تصویر از کتابخانه</DialogTitle>
            <DialogDescription className="text-xs sm:text-sm leading-relaxed">
              {deleteTarget?.usageCount > 0 ? (
                <>
                  تصویر «<strong className="text-slate-900">{deleteTarget?.title}</strong>»
                  هم‌اکنون در{" "}
                  <strong className="text-red-600">
                    {formatNumber(deleteTarget?.usageCount)}
                  </strong>{" "}
                  محصول، بنر یا مقاله استفاده شده است و قابل حذف نیست. ابتدا تصویر جایگزین
                  را در بخش مربوطه انتخاب کنید.
                </>
              ) : (
                <>
                  آیا از حذف تصویر «
                  <strong className="text-slate-900">{deleteTarget?.title}</strong>» اطمینان
                  دارید؟ این عملیات قابل بازگشت نیست.
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleteMedia.isPending}
            >
              بستن
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleteMedia.isPending || (deleteTarget?.usageCount || 0) > 0}
              className="font-medium"
            >
              {deleteMedia.isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
              حذف نهایی تصویر
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
