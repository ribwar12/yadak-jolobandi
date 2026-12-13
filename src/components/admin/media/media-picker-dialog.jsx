"use client";

import { useEffect, useState } from "react";
import { Check, Images, Search, UploadCloud } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAdminMedia } from "@/hooks/queries/use-admin";
import { cn, formatNumber } from "@/lib/utils";
import {
  getMediaFolderLabel,
  MEDIA_FOLDERS,
  MediaUploadDropzone,
} from "./media-upload-dropzone";

const PICKER_FOLDERS = [{ value: "all", label: "همه" }, ...MEDIA_FOLDERS];

export function MediaPickerDialog({
  open,
  onOpenChange,
  mode = "single",
  selectedUrls = [],
  defaultFolder = "products",
  title = "انتخاب تصویر از کتابخانه رسانه",
  onConfirm,
}) {
  const [activeTab, setActiveTab] = useState("library");
  const [folderFilter, setFolderFilter] = useState(defaultFolder || "all");
  const [searchTerm, setSearchTerm] = useState("");
  const [draftSelection, setDraftSelection] = useState([]);

  const { data, isLoading } = useAdminMedia(
    { folder: folderFilter, q: searchTerm },
    { enabled: open }
  );

  useEffect(() => {
    if (open) {
      setActiveTab("library");
      setFolderFilter(defaultFolder || "all");
      setSearchTerm("");
      setDraftSelection(Array.isArray(selectedUrls) ? selectedUrls.filter(Boolean) : []);
    }
  }, [open, defaultFolder, selectedUrls]);

  const items = data?.items || [];

  const toggleItem = (url) => {
    if (mode === "single") {
      setDraftSelection([url]);
      return;
    }

    setDraftSelection((prev) =>
      prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url]
    );
  };

  const handleUploaded = (uploadedItems) => {
    const urls = (uploadedItems || []).map((i) => i.url).filter(Boolean);
    if (urls.length === 0) return;

    if (mode === "single") {
      setDraftSelection([urls[0]]);
      onConfirm([urls[0]]);
      onOpenChange(false);
      return;
    }

    setDraftSelection((prev) => [...new Set([...prev, ...urls])]);
    setFolderFilter("all");
    setActiveTab("library");
  };

  const handleConfirm = () => {
    onConfirm(draftSelection);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Images className="h-5 w-5 text-accent" />
            <span>{title}</span>
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            {mode === "multiple"
              ? "می‌توانید چند تصویر را برای گالری محصول انتخاب کنید یا تصویر جدید آپلود کنید."
              : "یک تصویر را از کتابخانه انتخاب کنید یا فایل جدید آپلود کنید."}
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="flex-1 min-h-0 flex flex-col"
        >
          <TabsList className="grid w-full grid-cols-2 h-10 bg-slate-100">
            <TabsTrigger value="library" className="gap-1.5 text-xs sm:text-sm font-medium">
              <Images className="h-4 w-4" />
              <span>انتخاب از کتابخانه رسانه</span>
            </TabsTrigger>
            <TabsTrigger value="upload" className="gap-1.5 text-xs sm:text-sm font-medium">
              <UploadCloud className="h-4 w-4" />
              <span>آپلود تصویر جدید</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent
            value="library"
            className="flex-1 min-h-0 flex flex-col gap-3 mt-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {PICKER_FOLDERS.map((f) => {
                  const active = folderFilter === f.value;
                  return (
                    <button
                      key={f.value}
                      type="button"
                      onClick={() => setFolderFilter(f.value)}
                      className={cn(
                        "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                        active
                          ? "border-transparent bg-orange-50 text-accent"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      )}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="h-4 w-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="جستجوی تصویر..."
                  className="pr-9 h-9 text-sm"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/50 p-3 min-h-[280px] max-h-[420px]">
              {isLoading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <Skeleton key={i} className="h-40 w-full rounded-xl" />
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-60 text-center px-4">
                  <Images className="h-10 w-10 text-slate-300 mb-2" />
                  <p className="text-sm font-medium text-slate-700">
                    تصویری در این پوشه وجود ندارد
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveTab("upload")}
                    className="mt-3 gap-1.5 text-xs font-medium"
                  >
                    <UploadCloud className="h-4 w-4 text-accent" />
                    <span>آپلود تصویر جدید</span>
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {items.map((item) => {
                    const selectedIdx = draftSelection.indexOf(item.url);
                    const isSelected = selectedIdx !== -1;
                    const isSvg =
                      item.mimeType === "image/svg+xml" ||
                      (item.url || "").endsWith(".svg");

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleItem(item.url)}
                        className={cn(
                          "group relative flex flex-col overflow-hidden rounded-xl border bg-white text-right transition-all",
                          isSelected
                            ? "border-accent ring-2 ring-orange-200 shadow-sm"
                            : "border-slate-200 hover:border-slate-300"
                        )}
                      >
                        <div
                          className={cn(
                            "relative aspect-square w-full overflow-hidden border-b border-slate-100",
                            isSvg ? "bg-slate-50 p-4" : "bg-slate-100"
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

                          {isSelected ? (
                            <span className="absolute top-2 left-2 flex h-6 min-w-[24px] items-center justify-center rounded-full bg-accent px-1.5 text-xs font-semibold text-white shadow">
                              {mode === "multiple" ? (
                                formatNumber(selectedIdx + 1)
                              ) : (
                                <Check className="h-3.5 w-3.5" />
                              )}
                            </span>
                          ) : (
                            <span className="absolute top-2 left-2 flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 bg-white/85 opacity-0 group-hover:opacity-100 transition-opacity" />
                          )}

                          <Badge className="absolute bottom-2 right-2 bg-slate-900/80 text-white border-none text-xs">
                            {getMediaFolderLabel(item.folder)}
                          </Badge>
                        </div>

                        <div className="p-2.5">
                          <p className="text-xs font-medium text-slate-900 truncate">
                            {item.title}
                          </p>
                          <p
                            dir="ltr"
                            className="text-xs font-mono text-slate-400 truncate text-right mt-0.5"
                          >
                            {item.fileName}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="upload" className="mt-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <MediaUploadDropzone
                defaultFolder={defaultFolder || "products"}
                onUploaded={handleUploaded}
                compact
              />
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="flex-row items-center justify-between gap-2 pt-3 border-t border-slate-100">
          <div className="text-xs sm:text-sm font-medium text-slate-600 tabular-nums">
            {draftSelection.length > 0
              ? `${formatNumber(draftSelection.length)} تصویر انتخاب شده`
              : "تصویری انتخاب نشده است"}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              انصراف
            </Button>
            <Button
              type="button"
              onClick={handleConfirm}
              disabled={draftSelection.length === 0}
              className="bg-accent hover:bg-orange-700 text-white font-medium"
            >
              تایید و انتخاب
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
