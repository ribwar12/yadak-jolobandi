"use client";

import Link from "next/link";
import {
  ChevronLeft,
  Heart,
  LayoutGrid,
  LogOut,
  MapPin,
  Package,
  ShieldCheck,
  ShoppingCart,
  Store,
  User,
} from "lucide-react";
import { cn, formatNumber } from "@/lib/utils";

const NAV_ITEMS = [
  { key: "overview", label: "نمای کلی", icon: LayoutGrid },
  { key: "orders", label: "سفارش‌های من", icon: Package, countKey: "orders" },
  { key: "addresses", label: "آدرس‌های من", icon: MapPin, countKey: "addresses" },
  { key: "personal", label: "اطلاعات شخصی", icon: User },
  { key: "wishlist", label: "علاقه‌مندی‌ها", icon: Heart, countKey: "wishlist" },
  { key: "cart", label: "سبد خرید", icon: ShoppingCart, countKey: "cart" },
  { key: "security", label: "امنیت حساب", icon: ShieldCheck },
];

export function AccountSidebar({
  user,
  activeTab,
  onSelectTab,
  onLogout,
  counts = {},
}) {
  const displayName = user?.fullName || user?.username || user?.phone || "کاربر گرامی";

  return (
    <>
      {/* نسخه موبایل و تبلت: نوار اطلاعات کاربر + تب‌های اسکرول‌پذیر */}
      <div className="lg:hidden space-y-3">
        <div className="rounded-2xl bg-slate-900 text-white p-4 shadow-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 border border-white/15">
              <User className="h-5 w-5 text-orange-400" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400">حساب کاربری</p>
              <p className="text-sm font-black truncate">{displayName}</p>
              <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 mt-0.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span>حساب کاربری فعال</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1 rounded-lg border border-red-400/30 bg-red-500/15 px-2.5 py-1.5 text-xs font-bold text-red-200 hover:bg-red-500/25 shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>خروج</span>
          </button>
        </div>

        <nav
          aria-label="منوی حساب کاربری"
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            const countVal = item.countKey ? counts[item.countKey] || 0 : 0;

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectTab(item.key)}
                className={cn(
                  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-bold transition-colors shrink-0",
                  isActive
                    ? "border-accent bg-accent text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
                {countVal > 0 && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-black tabular-nums leading-none",
                      isActive ? "bg-white text-accent" : "bg-slate-100 text-slate-700"
                    )}
                  >
                    {formatNumber(countVal)}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* نسخه دسکتاپ: سایدبار کامل چسبان سمت راست */}
      <aside className="hidden lg:block rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="bg-gradient-to-bl from-slate-900 to-slate-800 text-white p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 border border-white/15">
              <User className="h-6 w-6 text-orange-400" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-slate-300">حساب کاربری</p>
              <p className="text-base font-black truncate">{displayName}</p>
            </div>
          </div>

          <div className="mt-3.5 flex items-center gap-1.5 text-xs text-slate-200">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span>حساب کاربری فعال</span>
          </div>
        </div>

        <nav aria-label="منوی حساب کاربری" className="p-2.5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            const countVal = item.countKey ? counts[item.countKey] || 0 : 0;

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectTab(item.key)}
                className={cn(
                  "w-full flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-bold transition-all",
                  isActive
                    ? "bg-accent text-white shadow-sm"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isActive ? "text-white" : "text-slate-500"
                    )}
                  />
                  <span className="truncate">{item.label}</span>
                </span>

                <span className="flex items-center gap-1.5 shrink-0">
                  {countVal > 0 && (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] font-black tabular-nums leading-none",
                        isActive ? "bg-white text-accent" : "bg-slate-100 text-slate-600"
                      )}
                    >
                      {formatNumber(countVal)}
                    </span>
                  )}
                  {isActive && <ChevronLeft className="h-4 w-4" />}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-2.5 space-y-1">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <Store className="h-4 w-4 text-slate-500" />
            <span>بازگشت به فروشگاه</span>
          </Link>

          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-bold text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span>خروج از حساب</span>
          </button>
        </div>
      </aside>
    </>
  );
}
