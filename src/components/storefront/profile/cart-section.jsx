"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, PhoneCall, ShoppingCart, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { QuantityStepper } from "@/components/shared/quantity-stepper";
import { useSiteSettings } from "@/hooks/queries/use-settings";
import { cn, formatNumber, formatPrice } from "@/lib/utils";
import { getCartTotals, useCartStore } from "@/store/use-cart-store";

export function CartSection() {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const { data: settings } = useSiteSettings();

  const isPriceUpdateMode = Boolean(settings?.priceUpdateMode);
  const totals = getCartTotals(items, settings);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-black text-slate-900">
            سبد خرید من
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            محصولات انتخاب‌شده شما آماده تکمیل سفارش
          </p>
        </div>

        <span className="rounded-full bg-orange-50 border border-orange-200 px-3 py-1 text-xs font-extrabold text-accent tabular-nums">
          {formatNumber(totals.totalCount)} عدد کالا
        </span>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="سبد خرید شما خالی است!"
          description="هنوز قطعه‌ای به سبد خرید اضافه نکرده‌اید. می‌توانید از کاتالوگ قطعات متناسب با خودروی خود را انتخاب کنید."
          actionLabel="مشاهده محصولات"
          actionHref="/products"
          className="rounded-2xl border border-slate-200 bg-white py-14"
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-8 space-y-3">
            {items.map((item) => {
              const lineKey = item.itemKey || item.productId;
              const isSvg = (item.image || "").endsWith(".svg");
              return (
                <div
                  key={lineKey}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Link
                      href={`/products/${item.slug}`}
                      className={cn(
                        "relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200",
                        isSvg ? "bg-slate-50" : "bg-white"
                      )}
                    >
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        sizes="80px"
                        className={isSvg ? "object-contain p-2" : "object-cover"}
                      />
                    </Link>

                    <div className="min-w-0 space-y-1">
                      <Link
                        href={`/products/${item.slug}`}
                        className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2 hover:text-accent transition-colors"
                      >
                        {item.title}
                      </Link>
                      <div className="flex flex-wrap items-center gap-2">
                        {item.selectedSize && (
                          <span className="inline-flex items-center rounded border border-orange-200 bg-orange-50 px-2 py-0.5 text-[11px] font-extrabold text-accent">
                            سایز {formatNumber(Number(item.selectedSize)) || item.selectedSize}
                          </span>
                        )}
                        <p className="text-xs text-slate-500 tabular-nums">
                          قیمت واحد: {formatPrice(item.effectivePrice)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    <QuantityStepper
                      value={item.quantity}
                      min={1}
                      max={item.stock || 99}
                      size="sm"
                      onChange={(next) => updateQuantity(lineKey, next)}
                      onRemove={() => removeItem(lineKey)}
                    />

                    <div className="text-left min-w-[96px] tabular-nums">
                      <span className="text-xs sm:text-sm font-black text-slate-900">
                        {formatPrice(item.effectivePrice * item.quantity)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(lineKey)}
                      aria-label="حذف از سبد"
                      className="text-slate-400 hover:text-red-600 p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="xl:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-black text-slate-900 pb-3 border-b border-slate-100">
              خلاصه سبد خرید
            </h2>

            <div className="space-y-2 text-xs sm:text-sm">
              <div className="flex items-center justify-between text-slate-600">
                <span>جمع کل کالاها:</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {formatPrice(totals.subtotal)}
                </span>
              </div>

              {totals.discountTotal > 0 && (
                <div className="flex items-center justify-between text-red-600">
                  <span>تخفیف شما:</span>
                  <span className="font-bold tabular-nums">
                    {formatPrice(totals.discountTotal)} −
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-slate-200 font-black text-slate-900">
                <span>مبلغ قابل پرداخت:</span>
                <span className="text-base text-accent tabular-nums">
                  {formatPrice(totals.payableItemsTotal)}
                </span>
              </div>
            </div>

            {isPriceUpdateMode ? (
              <Button
                variant="outline"
                size="lg"
                className="w-full gap-2 border-amber-400 bg-amber-50 text-amber-900 font-bold text-xs"
                asChild
              >
                <a href={`tel:${settings?.supportPhoneRaw || "02133990011"}`}>
                  <PhoneCall className="h-4 w-4" />
                  استعلام قیمت و ثبت تلفنی
                </a>
              </Button>
            ) : (
              <Button
                type="button"
                variant="accent"
                size="lg"
                onClick={() => router.push("/checkout")}
                className="w-full gap-2 font-black text-xs sm:text-sm"
              >
                <span>ادامه فرآیند خرید و تسویه</span>
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
