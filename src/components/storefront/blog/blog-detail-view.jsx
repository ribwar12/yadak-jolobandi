"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Calendar, Clock, User } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useBlogPostDetail } from "@/hooks/queries/use-storefront-extra";
import { formatPersianDate } from "@/lib/order-status";
import { formatNumber } from "@/lib/utils";

export function BlogDetailView({ slug }) {
  const { data, isLoading, isError } = useBlogPostDetail(slug);

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl space-y-4">
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-72 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError || !data?.post) {
    return (
      <div className="container mx-auto px-4 py-12">
        <EmptyState
          icon={BookOpen}
          title="مقاله مورد نظر یافت نشد"
          description="ممکن است این مقاله حذف شده یا هنوز در وضعیت پیش‌نویس باشد."
          actionLabel="بازگشت به لیست مقالات"
          actionHref="/blog"
        />
      </div>
    );
  }

  const { post, relatedPosts = [] } = data;
  const paragraphs = (post.content || "").split(/\n\n+/).filter(Boolean);

  return (
    <div className="container mx-auto px-4 py-6 sm:py-10 max-w-4xl space-y-8">
      <div>
        <Button variant="ghost" size="sm" asChild className="gap-1.5 text-xs font-bold">
          <Link href="/blog">
            <ArrowRight className="h-4 w-4" />
            <span>بازگشت به مقالات و راهنمای فنی</span>
          </Link>
        </Button>
      </div>

      <article className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div className="relative h-56 sm:h-72 bg-slate-900">
          <img
            src={post.coverImage}
            alt={post.title}
            className="h-full w-full object-cover opacity-85"
          />
        </div>

        <div className="p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <Badge variant="accent" className="text-xs">
              {post.category}
            </Badge>
            <span className="inline-flex items-center gap-1">
              <User className="h-3.5 w-3.5" />
              {post.authorName}
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="h-3.5 w-3.5" />
              {formatNumber(post.readingMinutes)} دقیقه مطالعه
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {formatPersianDate(post.publishedAt || post.createdAt, false)}
            </span>
          </div>

          <h1 className="text-xl sm:text-3xl font-black text-slate-900 leading-snug">
            {post.title}
          </h1>

          <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm font-semibold text-slate-700 leading-relaxed">
            {post.excerpt}
          </p>

          <div className="space-y-4 text-sm sm:text-base text-slate-800 leading-loose pt-2">
            {paragraphs.map((p, idx) => (
              <p key={idx} className="whitespace-pre-line">
                {p}
              </p>
            ))}
          </div>
        </div>
      </article>

      {relatedPosts.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-black text-slate-900">سایر مقالات فنی مرتبط</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {relatedPosts.map((item) => (
              <Link key={item.id} href={`/blog/${item.slug}`}>
                <Card className="h-full bg-white p-4 hover:shadow-md transition-all space-y-2">
                  <Badge variant="secondary" className="text-xs">
                    {item.category}
                  </Badge>
                  <h3 className="text-sm font-black text-slate-900 leading-snug line-clamp-2">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2">{item.excerpt}</p>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
