"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  Package,
  Phone,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Store,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPersianDate } from "@/lib/order-status";

export function OverviewSection({ user, onSelectTab }) {
  const displayName = user?.fullName || user?.username || user?.phone || "کاربر گرامی";
  const isPhoneVerified = Boolean(user?.phoneVerified);

  return (
    <div className="space-y-5">
      {/* بنر خوش‌آمدگویی بالای پنل کاربری */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-accent">
            <Sparkles className="h-4 w-4" />
            <span>پنل کاربری یدک‌جلوبندی</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">
            سلام، {displayName}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            به حساب کاربری خود خوش آمدید. از اینجا می‌توانید حساب، آدرس‌ها و سفارش‌های خود را مدیریت کنید.
          </p>
        </div>

        <Button
          variant="accent"
          size="default"
          className="gap-2 font-bold self-start sm:self-center shrink-0"
          asChild
        >
          <Link href="/">
            <Store className="h-4 w-4" />
            <span>مشاهده فروشگاه</span>
          </Link>
        </Button>
      </div>

      {/* کارت اطلاعات حساب (شبکه ۲×۲) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              اطلاعات حساب
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              مشخصات ثبت‌شده در حساب کاربری شما
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            حساب فعال
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-slate-200 text-accent">
              <User className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-slate-500">نام کاربری</p>
              <p className="text-sm font-extrabold text-slate-900 truncate mt-0.5">
                {user?.username || user?.fullName || "ثبت نشده"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-slate-200 text-accent">
              <Phone className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-slate-500">شماره موبایل</p>
              <p
                dir="ltr"
                className="text-sm font-mono font-extrabold text-slate-900 text-right mt-0.5"
              >
                {user?.phone || "—"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-slate-200 text-accent">
              <Calendar className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-slate-500">تاریخ عضویت</p>
              <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                {formatPersianDate(user?.createdAt, false)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-slate-200 text-accent">
              {isPhoneVerified ? (
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-amber-600" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-slate-500">وضعیت تأیید شماره موبایل</p>
              <p
                className={`text-sm font-extrabold mt-0.5 ${
                  isPhoneVerified ? "text-emerald-700" : "text-amber-700"
                }`}
              >
                {isPhoneVerified ? "تأیید شده" : "تأیید نشده"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* کارت دسترسی سریع */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900">
            دسترسی سریع
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            بخش موردنظر خود را انتخاب کنید
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <button
            type="button"
            onClick={() => onSelectTab("orders")}
            className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-right transition-all hover:border-accent hover:bg-orange-50/40"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-slate-200 text-accent">
                <Package className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-black text-slate-900 group-hover:text-accent transition-colors">
                  سفارش‌های من
                </p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  مشاهده و پیگیری سفارش‌ها
                </p>
              </div>
            </div>
            <ArrowLeft className="h-4 w-4 text-slate-400 group-hover:text-accent shrink-0 transition-transform group-hover:-translate-x-0.5" />
          </button>

          <button
            type="button"
            onClick={() => onSelectTab("addresses")}
            className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-right transition-all hover:border-accent hover:bg-orange-50/40"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-slate-200 text-accent">
                <MapPin className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-black text-slate-900 group-hover:text-accent transition-colors">
                  آدرس‌های من
                </p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  مدیریت نشانی‌های ارسال
                </p>
              </div>
            </div>
            <ArrowLeft className="h-4 w-4 text-slate-400 group-hover:text-accent shrink-0 transition-transform group-hover:-translate-x-0.5" />
          </button>

          <button
            type="button"
            onClick={() => onSelectTab("personal")}
            className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-right transition-all hover:border-accent hover:bg-orange-50/40"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-slate-200 text-accent">
                <Settings className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-black text-slate-900 group-hover:text-accent transition-colors">
                  اطلاعات شخصی
                </p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  مشاهده و ویرایش اطلاعات حساب
                </p>
              </div>
            </div>
            <ArrowLeft className="h-4 w-4 text-slate-400 group-hover:text-accent shrink-0 transition-transform group-hover:-translate-x-0.5" />
          </button>
        </div>
      </section>
    </div>
  );
}
