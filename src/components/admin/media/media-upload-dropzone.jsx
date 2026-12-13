"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUploadMedia } from "@/hooks/queries/use-admin";
import { prepareMediaUpload } from "@/lib/image-upload";
import { cn, formatNumber } from "@/lib/utils";

export const MEDIA_FOLDERS = [
  { value: "products", label: "محصولات" },
  { value: "banners", label: "بنرها" },
  { value: "blog", label: "مقالات" },
  { value: "general", label: "عمومی" },
];

export function getMediaFolderLabel(folder) {
  return MEDIA_FOLDERS.find((f) => f.value === folder)?.label || "عمومی";
}

export function MediaUploadDropzone({
  defaultFolder = "products",
  onUploaded = undefined,
  compact = false,
}) {
  const fileInputRef = useRef(null);
  const uploadMedia = useUploadMedia();

  const [folder, setFolder] = useState(
    MEDIA_FOLDERS.some((f) => f.value === defaultFolder) ? defaultFolder : "products"
  );
  const [titleInput, setTitleInput] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const processFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    setIsUploading(true);
    const uploaded = [];
    let failedCount = 0;

    try {
      for (let idx = 0; idx < files.length; idx += 1) {
        const file = files[idx];
        const perFileTitle =
          titleInput.trim() && files.length > 1
            ? `${titleInput.trim()} (${formatNumber(idx + 1)})`
            : titleInput.trim();
        try {
          const payload = await prepareMediaUpload(file, {
            folder,
            title: perFileTitle,
          });
          const saved = await uploadMedia.mutateAsync(payload);
          uploaded.push(saved);
        } catch (err) {
          failedCount += 1;
          toast.error(err?.message || `خطا در آپلود ${file.name}`);
        }
      }

      if (uploaded.length > 0) {
        toast.success(
          uploaded.length === 1
            ? `تصویر «${uploaded[0].title}» در کتابخانه ثبت شد`
            : `${formatNumber(uploaded.length)} تصویر با موفقیت آپلود شد`
        );
        setTitleInput("");
        if (onUploaded) {
          onUploaded(uploaded);
        }
      } else if (failedCount === 0) {
        toast.error("فایلی آپلود نشد");
      }
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (!isUploading) {
      processFiles(e.dataTransfer?.files);
    }
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs sm:text-sm font-medium text-slate-700">
            پوشه مقصد تصویر
          </Label>
          <Select value={folder} onValueChange={setFolder} disabled={isUploading}>
            <SelectTrigger className="h-10 bg-white">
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

        <div className="space-y-1.5">
          <Label
            htmlFor="media-title-input"
            className="text-xs sm:text-sm font-medium text-slate-700"
          >
            عنوان تصویر (اختیاری)
          </Label>
          <Input
            id="media-title-input"
            value={titleInput}
            onChange={(e) => setTitleInput(e.target.value)}
            disabled={isUploading}
            placeholder="مثلاً: سیبک طبق پژو ۲۰۶ امیرنیا"
            className="h-10 bg-white"
          />
        </div>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => !isUploading && fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !isUploading) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={cn(
          "flex flex-col items-center justify-center text-center rounded-xl border-2 border-dashed transition-colors cursor-pointer select-none",
          compact ? "px-4 py-6" : "px-6 py-8",
          isDragging
            ? "border-accent bg-orange-50/60"
            : "border-slate-300 bg-slate-50/70 hover:border-slate-400 hover:bg-slate-50",
          isUploading && "opacity-75 cursor-wait"
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/svg+xml"
          className="hidden"
          onChange={(e) => processFiles(e.target.files)}
        />

        {isUploading ? (
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-accent" />
            <p className="text-sm font-medium text-slate-800">
              در حال پردازش و فشرده‌سازی تصویر...
            </p>
          </div>
        ) : (
          <>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white border border-slate-200 text-accent shadow-sm mb-3">
              <UploadCloud className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-slate-900">
              تصاویر را اینجا بکشید و رها کنید یا کلیک کنید
            </p>
            <p className="text-xs text-slate-500 mt-1">
              پشتیبانی از فرمت‌های JPG، PNG، WebP و SVG تا سقف ۵ مگابایت (امکان انتخاب چند
              فایل هم‌زمان)
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3 h-9 gap-1.5 bg-white text-xs sm:text-sm font-medium"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
            >
              <ImagePlus className="h-4 w-4 text-accent" />
              <span>انتخاب فایل از سیستم</span>
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
