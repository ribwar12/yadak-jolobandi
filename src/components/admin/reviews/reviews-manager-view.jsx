"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  Loader2,
  MessageSquareReply,
  MessageSquareText,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  X,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminReviews,
  useDeleteAdminReview,
  useUpdateAdminReview,
} from "@/hooks/queries/use-admin";
import { formatPersianDate } from "@/lib/order-status";
import { cn, formatNumber } from "@/lib/utils";

const STATUS_TABS = [
  { key: "all", label: "همه نظرات" },
  { key: "pending", label: "در انتظار تایید" },
  { key: "approved", label: "تاییدشده" },
  { key: "rejected", label: "ردشده" },
];

const STATUS_BADGE = {
  pending: { label: "در انتظار بررسی", variant: "warning" },
  approved: { label: "منتشرشده", variant: "success" },
  rejected: { label: "ردشده", variant: "destructive" },
};

export function ReviewsManagerView() {
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const [replyTarget, setReplyTarget] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data, isLoading } = useAdminReviews({
    status: status !== "all" ? status : undefined,
    q: q.trim() || undefined,
  });

  const updateReview = useUpdateAdminReview();
  const deleteReview = useDeleteAdminReview();

  const reviews = data?.items || [];
  const counts = data?.counts || {};

  const handleOpenReply = (review) => {
    setReplyTarget(review);
    setReplyText(review.adminReply || "");
  };

  const handleSaveReply = async (e) => {
    e.preventDefault();
    if (!replyTarget) return;
    await updateReview.mutateAsync({
      id: replyTarget.id,
      payload: {
        status: "approved",
        adminReply: replyText,
      },
    });
    setReplyTarget(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteReview.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {STATUS_TABS.map((tab) => {
          const active = status === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatus(tab.key)}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors",
                active
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs tabular-nums",
                  active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                )}
              >
                {formatNumber(counts[tab.key] || 0)}
              </span>
            </button>
          );
        })}
      </div>

      <Card className="bg-white p-4">
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="جستجو در نام مشتری، نام محصول یا متن نظر..."
            className="pr-9 h-10 text-sm"
          />
        </div>
      </Card>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-36 w-full rounded-xl" />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <Card className="bg-white p-8">
          <EmptyState
            icon={MessageSquareText}
            title="نظری در این وضعیت وجود ندارد"
            description="فیلتر وضعیت را تغییر دهید تا نظرات دیگر نمایش داده شوند."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => {
            const badge = STATUS_BADGE[review.status] || STATUS_BADGE.pending;
            return (
              <Card key={review.id} className="bg-white p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {review.authorName}
                    </span>
                    {review.isVerifiedBuyer && (
                      <Badge variant="success" className="gap-1 text-xs">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>خریدار محصول</span>
                      </Badge>
                    )}
                    {review.carName && (
                      <Badge variant="secondary" className="text-xs">
                        {review.carName}
                      </Badge>
                    )}
                    <Badge variant={badge.variant} className="text-xs">
                      {badge.label}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-0.5 text-amber-500">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={cn(
                            "h-4 w-4",
                            i < review.rating
                              ? "fill-amber-400 text-amber-500"
                              : "text-slate-200"
                          )}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-slate-500">
                      {formatPersianDate(review.createdAt, false)}
                    </span>
                  </div>
                </div>

                <div className="text-xs font-medium text-slate-500">
                  محصول:{" "}
                  <Link
                    href={`/products/${review.productSlug || review.productId}`}
                    target="_blank"
                    className="text-accent hover:underline"
                  >
                    {review.productTitle}
                  </Link>
                </div>

                <p className="text-sm text-slate-800 leading-relaxed">{review.comment}</p>

                {review.adminReply && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                    <span className="font-semibold text-slate-900">پاسخ فروشگاه: </span>
                    <span>{review.adminReply}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  {review.status !== "approved" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={updateReview.isPending}
                      onClick={() =>
                        updateReview.mutate({
                          id: review.id,
                          payload: { status: "approved" },
                        })
                      }
                      className="h-9 gap-1.5 text-xs sm:text-sm font-medium border-transparent bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    >
                      <Check className="h-4 w-4" />
                      <span>تایید و انتشار</span>
                    </Button>
                  )}

                  {review.status !== "rejected" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={updateReview.isPending}
                      onClick={() =>
                        updateReview.mutate({
                          id: review.id,
                          payload: { status: "rejected" },
                        })
                      }
                      className="h-9 gap-1.5 text-xs sm:text-sm font-medium border-transparent bg-amber-50 text-amber-800 hover:bg-amber-100"
                    >
                      <X className="h-4 w-4" />
                      <span>رد نظر</span>
                    </Button>
                  )}

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleOpenReply(review)}
                    className="h-9 gap-1.5 text-xs sm:text-sm font-medium"
                  >
                    <MessageSquareReply className="h-4 w-4" />
                    <span>{review.adminReply ? "ویرایش پاسخ" : "پاسخ و انتشار"}</span>
                  </Button>

                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    onClick={() => setDeleteTarget(review)}
                    className="h-9 w-9 text-red-600 hover:bg-red-50"
                    title="حذف نظر"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={Boolean(replyTarget)}
        onOpenChange={(open) => !open && setReplyTarget(null)}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>پاسخ رسمی فروشگاه به نظر خریدار</DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              با ذخیره پاسخ، وضعیت نظر به‌صورت خودکار تایید و در صفحه محصول منتشر می‌شود.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveReply} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="rev-reply">متن پاسخ فروشگاه</Label>
              <textarea
                id="rev-reply"
                rows={4}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="ممنون از خرید شما..."
                className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setReplyTarget(null)}
              >
                انصراف
              </Button>
              <Button
                type="submit"
                disabled={updateReview.isPending}
                className="bg-accent hover:bg-orange-700 text-white text-sm font-medium"
              >
                {updateReview.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin ml-2" />
                )}
                ثبت پاسخ و تایید نظر
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>حذف نظر مشتری</DialogTitle>
            <DialogDescription className="pt-2 text-sm">
              آیا از حذف نظر «{deleteTarget?.authorName}» مطمئن هستید؟
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleteReview.isPending}
            >
              انصراف
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleteReview.isPending}
            >
              {deleteReview.isPending && (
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
