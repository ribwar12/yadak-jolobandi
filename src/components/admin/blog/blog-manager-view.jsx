"use client";

import { useState } from "react";
import Link from "next/link";
import { Edit3, ExternalLink, FileText, Loader2, Plus, Search, Trash2 } from "lucide-react";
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAdminPosts, useDeletePost } from "@/hooks/queries/use-admin";
import { formatPersianDate } from "@/lib/order-status";
import { cn, formatNumber } from "@/lib/utils";
import { PostFormDialog } from "./post-form-dialog";

const STATUS_TABS = [
  { key: "all", label: "همه مقالات" },
  { key: "published", label: "منتشرشده" },
  { key: "draft", label: "پیش‌نویس" },
];

export function BlogManagerView() {
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const [dialogState, setDialogState] = useState({ open: false, item: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data, isLoading } = useAdminPosts({
    status: status !== "all" ? status : undefined,
    q: q.trim() || undefined,
  });

  const deletePost = useDeletePost();

  const posts = data?.items || [];
  const counts = data?.counts || {};

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deletePost.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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

        <Button
          type="button"
          onClick={() => setDialogState({ open: true, item: null })}
          className="h-10 bg-accent hover:bg-orange-700 text-white text-sm font-medium gap-1.5 shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>مقاله فنی جدید</span>
        </Button>
      </div>

      <Card className="bg-white p-4">
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="جستجو در عنوان یا دسته‌بندی مقاله..."
            className="pr-9 h-10 text-sm"
          />
        </div>
      </Card>

      <Card className="bg-white overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={FileText}
              title="مقاله‌ای یافت نشد"
              description="مقاله جدیدی بنویسید یا فیلتر جستجو را تغییر دهید."
              actionLabel="نوشتن مقاله جدید"
              onAction={() => setDialogState({ open: true, item: null })}
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>عنوان مقاله</TableHead>
                <TableHead>دسته‌بندی و نویسنده</TableHead>
                <TableHead>وضعیت</TableHead>
                <TableHead>تاریخ انتشار</TableHead>
                <TableHead className="text-left">عملیات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {posts.map((post) => (
                <TableRow key={post.id}>
                  <TableCell>
                    <div className="text-sm font-medium text-slate-900 max-w-md line-clamp-1">
                      {post.title}
                    </div>
                    <div className="text-xs font-mono text-slate-400 mt-0.5">
                      /blog/{post.slug}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm font-medium text-slate-800">
                      {post.category}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {post.authorName} • {formatNumber(post.readingMinutes)} دقیقه مطالعه
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={post.status === "published" ? "success" : "warning"}
                      className="text-xs"
                    >
                      {post.status === "published" ? "منتشرشده" : "پیش‌نویس"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-slate-600">
                    {formatPersianDate(post.publishedAt || post.createdAt, false)}
                  </TableCell>
                  <TableCell className="text-left">
                    <div className="flex items-center justify-end gap-1.5">
                      {post.status === "published" && (
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          asChild
                          className="h-8 w-8"
                          title="مشاهده در سایت"
                        >
                          <Link href={`/blog/${post.slug}`} target="_blank">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        className="h-8 w-8"
                        onClick={() => setDialogState({ open: true, item: post })}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        className="h-8 w-8 text-red-600 hover:bg-red-50"
                        onClick={() => setDeleteTarget(post)}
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

      <PostFormDialog
        open={dialogState.open}
        onOpenChange={(open) => setDialogState((s) => ({ ...s, open }))}
        post={dialogState.item}
      />

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>حذف مقاله</DialogTitle>
            <DialogDescription className="pt-2 text-sm">
              آیا از حذف مقاله «{deleteTarget?.title}» مطمئن هستید؟
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deletePost.isPending}
            >
              انصراف
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deletePost.isPending}
            >
              {deletePost.isPending && (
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
