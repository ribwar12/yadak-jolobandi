"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, PhoneCall, ShoppingCart, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { PriceTag } from "@/components/shared/price-tag";
import { useSiteSettings } from "@/hooks/queries/use-settings";
import { cn, formatNumber } from "@/lib/utils";
import { useCartStore } from "@/store/use-cart-store";
import { useWishlistStore } from "@/store/use-wishlist-store";

export function WishlistSection() {
  const items = useWishlistStore((s) => s.items);
  const removeItem = useWishlistStore((s) => s.removeItem);
  const addItem = useCartStore((s) => s.addItem);
  const { data: settings } = useSiteSettings();
  const isPriceUpdateMode = Boolean(settings?.priceUpdateMode);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-black text-slate-900 inline-flex items-center gap-2">
            <span>علاقه‌مندی‌های من</span>
            <Heart className="h-5 w-5 text-red-500 fill-red-500" />
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            محصولات نشان‌شده شما برای خرید سریع‌تر اینجا نگهداری می‌شوند.
          </p>
        </div>

        <span className="rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-xs font-extrabold text-slate-700 tabular-nums">
          {formatNumber(items.length)} محصول
        </span>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="هنوز محصولی به علاقه‌مندی‌ها اضافه نکرده‌اید!"
          description="قطعات موردنظرتان را با زدن دکمه قلب روی کارت محصول ذخیره کنید تا همیشه در دسترس باشد."
          actionLabel="مشاهده محصولات"
          actionHref="/products"
          className="rounded-2xl border border-slate-200 bg-white py-14"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => {
            const isOutOfStock = Number(item.stock) <= 0;
            const isSvg = (item.image || "").endsWith(".svg");

            return (
              <div
                key={item.productId}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex gap-3.5 items-center"
              >
                <Link
                  href={`/products/${item.slug}`}
                  className={cn(
                    "relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-200/80",
                    isSvg ? "bg-slate-50" : "bg-white"
                  )}
                >
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    sizes="96px"
                    className={isSvg ? "object-contain p-2.5" : "object-cover"}
                  />
                </Link>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/products/${item.slug}`}
                      className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2 hover:text-accent transition-colors"
                    >
                      {item.title}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      aria-label="حذف از علاقه‌مندی‌ها"
                      className="text-slate-400 hover:text-red-600 p-1 shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                    {isPriceUpdateMode ? (
                      <Button variant="outline" size="sm" className="h-8 text-xs gap-1" asChild>
                        <a href={`tel:${settings?.supportPhoneRaw || "02133990011"}`}>
                          <PhoneCall className="h-3.5 w-3.5" />
                          استعلام قیمت
                        </a>
                      </Button>
                    ) : Array.isArray(item.sizeOptions) &&
                      item.sizeOptions.length > 0 &&
                      !isOutOfStock ? (
                      <Button
                        variant="accent"
                        size="sm"
                        asChild
                        className="h-8 gap-1 px-2.5 text-xs font-bold shrink-0"
                      >
                        <Link href={`/products/${item.slug}`}>
                          <span>انتخاب سایز</span>
                        </Link>
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant={isOutOfStock ? "secondary" : "accent"}
                        size="sm"
                        disabled={isOutOfStock}
                        onClick={() =>
                          addItem(
                            {
                              id: item.productId,
                              slug: item.slug,
                              title: item.title,
                              images: [item.image],
                              price: item.price,
                              discountPrice: item.discountPrice,
                              stock: item.stock,
                              isBundle: item.isBundle,
                              brand: { name: item.brandName },
                              warranty: item.warranty,
                              position: item.position,
                              sizeOptions: item.sizeOptions || [],
                              compatibleCarIds: item.compatibleCarIds,
                            },
                            1
                          )
                        }
                        className="h-8 gap-1 px-2.5 text-xs font-bold shrink-0"
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                        <span>{isOutOfStock ? "ناموجود" : "افزودن"}</span>
                      </Button>
                    )}

                    <PriceTag
                      price={item.price}
                      discountPrice={item.discountPrice}
                      size="sm"
                      showDiscountBadge
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
