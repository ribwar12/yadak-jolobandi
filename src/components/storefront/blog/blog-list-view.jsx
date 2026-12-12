"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Clock, Search, User } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useBlogPosts } from "@/hooks/queries/use-storefront-extra";
import { formatPersianDate } from "@/lib/order-status";
import { cn, formatNumber } from "@/lib/utils";

export function BlogListView() {
  const [category, setCategory] = useState("all");
  const [q, setQ] = useState("");

  const { data, isLoading } = useBlogPosts({
    category: category !== "all" ? category : undefined,
    q: q.trim() || undefined,
  });

  const posts = data?.items || [];
  const categories = data?.categories || [];

  return (
    <div className="container mx-auto px-4 py-6 sm:py-10 space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 border border-orange-200 px-3 py-1 text-xs font-bold text-accent">
          <BookOpen className="h-3.5 w-3.5" />
          <span>دانشنامه تخصصی تعلیق، جلوبندی و عیب‌یابی خودرو</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
          مقالات و راهنمای فنی نصب قطعات جلوبندی
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
          نکات مکانیکی، گشتاور بستن پیچ‌ها، روش تشخیص قطعات معیوب و مقایسه استاندارد
          قطعات فابریک و اسپرت.
        </p>

        <div className="pt-2 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCategory("all")}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors",
                category === "all"
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              )}
            >
              همه موضوعات
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors",
                  category === cat
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="جستجو در مقالات..."
              className="pr-9 h-10 text-xs sm:text-sm"
            />
          </div>
        </div>
      </section>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-80 rounded-2xl" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="مقاله‌ای یافت نشد"
          description="عبارت جستجو یا دسته‌بندی را تغییر دهید."
          actionLabel="نمایش همه مقالات"
          onAction={() => {
            setCategory("all");
            setQ("");
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {posts.map((post) => (
            <Link key={post.id} href={`/blog/${post.slug}`} className="group">
              <Card className="h-full overflow-hidden bg-white transition-all hover:shadow-md hover:border-slate-300 flex flex-col">
                <div className="relative h-44 bg-slate-900 overflow-hidden">
                  <img
                    src={post.coverImage}
                    alt={post.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 opacity-90"
                  />
                  <div className="absolute top-3 right-3">
                    <Badge variant="accent" className="text-xs">
                      {post.category}
                    </Badge>
                  </div>
                </div>

                <div className="flex-1 p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <h2 className="text-base font-black text-slate-900 leading-snug group-hover:text-accent transition-colors">
                      {post.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                      {post.excerpt}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3.5 w-3.5" />
                        {post.authorName}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3.5 w-3.5" />
                        {formatNumber(post.readingMinutes)} دقیقه
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-bold text-accent">
                      <span>مطالعه</span>
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
