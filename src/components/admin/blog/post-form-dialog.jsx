"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { FileText, Images, Loader2, Wand2 } from "lucide-react";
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
import { useCreatePost, useUpdatePost } from "@/hooks/queries/use-admin";
import { toEnglishDigits } from "@/lib/utils";
import { adminPostSchema } from "@/schemas/admin.schema";

const COVER_PRESETS = [
  { label: "تعمیرگاه و سیستم تعلیق", value: "/images/banners/hero-workshop.jpg" },
  { label: "کمک‌فنر و فنر لول", value: "/images/banners/hero-shocks.jpg" },
  { label: "پک کامل جلوبندی", value: "/images/banners/hero-bundles.jpg" },
];

const POST_CATEGORIES = [
  "آموزش نصب و گشتاور",
  "عیب‌یابی جلوبندی",
  "راهنمای خرید قطعه",
  "نکات نگهداری خودرو",
];

function getDefaultValues(post) {
  if (post) {
    return {
      title: post.title || "",
      slug: post.slug || "",
      category: post.category || POST_CATEGORIES[0],
      excerpt: post.excerpt || "",
      content: post.content || "",
      coverImage: post.coverImage || "/images/banners/hero-workshop.jpg",
      authorName: post.authorName || "تیم فنی یدک‌جلوبندی",
      readingMinutes: post.readingMinutes ?? 4,
      metaTitle: post.metaTitle || "",
      metaDescription: post.metaDescription || "",
      status: post.status === "draft" ? "draft" : "published",
    };
  }
  return {
    title: "",
    slug: "",
    category: POST_CATEGORIES[0],
    excerpt: "",
    content: "",
    coverImage: "/images/banners/hero-workshop.jpg",
    authorName: "تیم فنی یدک‌جلوبندی",
    readingMinutes: 4,
    metaTitle: "",
    metaDescription: "",
    status: "published",
  };
}

export function PostFormDialog({ open, onOpenChange, post = null }) {
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const createPost = useCreatePost();
  const updatePost = useUpdatePost();
  const isEditing = Boolean(post);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(adminPostSchema),
    defaultValues: getDefaultValues(post),
  });

  useEffect(() => {
    if (open) {
      reset(getDefaultValues(post));
    }
  }, [open, post, reset]);

  const coverImage = watch("coverImage");

  const handleGenerateSlug = () => {
    const raw = toEnglishDigits(watch("slug") || `guide-${Date.now()}`)
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    setValue("slug", raw || `guide-${Date.now()}`, { shouldValidate: true });
  };

  const onSubmit = async (values) => {
    if (isEditing) {
      await updatePost.mutateAsync({ id: post.id, payload: values });
    } else {
      await createPost.mutateAsync(values);
    }
    onOpenChange(false);
  };

  const isPending = createPost.isPending || updatePost.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-accent" />
            <span>{isEditing ? "ویرایش مقاله فنی" : "نوشتن مقاله / راهنمای فنی جدید"}</span>
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            مقالات منتشرشده بلافاصله در بخش «مقالات و راهنمای فنی» سایت قابل مشاهده
            هستند.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="post-title">عنوان مقاله *</Label>
              <Input
                id="post-title"
                {...register("title")}
                placeholder="مثلاً: علت صدای تق‌تق جلوبندی پژو ۲۰۶"
              />
              {errors.title && (
                <p className="text-xs font-semibold text-red-600">
                  {errors.title.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="post-slug">نشانی یکتا (Slug)</Label>
              <div className="flex gap-1.5">
                <Input
                  id="post-slug"
                  dir="ltr"
                  {...register("slug")}
                  className="font-mono text-left"
                  placeholder="206-suspension-noise"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleGenerateSlug}
                  title="ساخت اسلاگ خودکار"
                >
                  <Wand2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>دسته‌بندی مقاله *</Label>
              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {POST_CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="post-author">نویسنده *</Label>
              <Input id="post-author" {...register("authorName")} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="post-min">زمان مطالعه (دقیقه)</Label>
                <Input
                  id="post-min"
                  dir="ltr"
                  {...register("readingMinutes")}
                  className="font-mono text-left"
                />
              </div>

              <div className="space-y-1.5">
                <Label>وضعیت انتشار</Label>
                <Controller
                  control={control}
                  name="status"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="published">منتشرشده</SelectItem>
                        <SelectItem value="draft">پیش‌نویس</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>تصویر شاخص آماده</Label>
              <Select
                value={
                  COVER_PRESETS.some((p) => p.value === coverImage)
                    ? coverImage
                    : "custom"
                }
                onValueChange={(val) => {
                  if (val !== "custom") setValue("coverImage", val);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {COVER_PRESETS.map((p) => (
                    <SelectItem key={p.value} value={p.value}>
                      {p.label}
                    </SelectItem>
                  ))}
                  <SelectItem value="custom">مسیر یا فایل آپلودشده</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="post-cover">آدرس تصویر شاخص *</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setMediaPickerOpen(true)}
                  className="h-7 px-2 gap-1 text-xs font-bold"
                >
                  <Images className="h-3.5 w-3.5 text-accent" />
                  <span>کتابخانه رسانه</span>
                </Button>
              </div>
              <div className="flex items-center gap-2">
                {coverImage && (
                  <img
                    src={coverImage}
                    alt="پیش‌نمایش شاخص مقاله"
                    className="h-10 w-14 rounded-lg border border-slate-200 bg-slate-100 object-cover shrink-0"
                  />
                )}
                <Input
                  id="post-cover"
                  dir="ltr"
                  {...register("coverImage")}
                  className="font-mono text-left"
                />
              </div>
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="post-excerpt">خلاصه معرفی مقاله *</Label>
              <textarea
                id="post-excerpt"
                rows={2}
                {...register("excerpt")}
                className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              />
              {errors.excerpt && (
                <p className="text-xs font-semibold text-red-600">
                  {errors.excerpt.message}
                </p>
              )}
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="post-content">متن کامل راهنمای فنی *</Label>
              <textarea
                id="post-content"
                rows={7}
                {...register("content")}
                className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              />
              {errors.content && (
                <p className="text-xs font-semibold text-red-600">
                  {errors.content.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="post-meta-title">عنوان سئو (Meta Title)</Label>
              <Input id="post-meta-title" {...register("metaTitle")} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="post-meta-desc">توضیحات سئو (Meta Description)</Label>
              <Input id="post-meta-desc" {...register("metaDescription")} />
            </div>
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
              {isEditing ? "ذخیره تغییرات مقاله" : "ثبت و انتشار مقاله"}
            </Button>
          </DialogFooter>
        </form>

        <MediaPickerDialog
          open={mediaPickerOpen}
          onOpenChange={setMediaPickerOpen}
          mode="single"
          defaultFolder="blog"
          selectedUrls={coverImage ? [coverImage] : []}
          title="انتخاب تصویر شاخص مقاله"
          onConfirm={(urls) => {
            if (urls?.[0]) {
              setValue("coverImage", urls[0], { shouldValidate: true });
            }
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
