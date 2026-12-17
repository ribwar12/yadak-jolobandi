"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Store,
  User,
} from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import {
  useAdminLogin,
  useAdminRequestOtp,
  useAdminVerifyOtp,
} from "@/hooks/queries/use-auth";
import { useIsDedicatedAdminHost } from "@/hooks/use-admin-host";
import { useHydrated } from "@/hooks/use-hydrated";
import { getFirstAllowedAdminRoute } from "@/lib/admin-permissions";
import {
  getStorefrontUrl,
  isExternalUrl,
  toAdminHref,
} from "@/lib/admin-routes";
import { cn, formatNumber, toEnglishDigits } from "@/lib/utils";
import { useAuthStore } from "@/store/use-auth-store";

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== "false";

const STEPS = [
  { id: "phone", number: "۱", label: "شماره موبایل" },
  { id: "otp", number: "۲", label: "کد تایید" },
  { id: "credentials", number: "۳", label: "نام کاربری و رمز" },
];

const DEMO_ADMINS = [
  {
    label: "مدیر ارشد",
    username: "admin",
    phone: "09120000000",
    password: "123456",
  },
  {
    label: "مدیر انبار",
    username: "anbar",
    phone: "09120000001",
    password: "123456",
  },
  {
    label: "مسئول قیمت‌گذاری",
    username: "pricing",
    phone: "09120000002",
    password: "123456",
  },
];

function formatCountdown(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${formatNumber(String(mins).padStart(2, "0"))}:${formatNumber(
    String(secs).padStart(2, "0")
  )}`;
}

export function AdminLoginView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const hydrated = useHydrated();
  const isDedicatedAdminHost = useIsDedicatedAdminHost();

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const requestOtp = useAdminRequestOtp();
  const verifyOtp = useAdminVerifyOtp();
  const adminLogin = useAdminLogin();

  const [step, setStep] = useState("phone");
  const [phone, setPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpVerificationToken, setOtpVerificationToken] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");

  const rawRedirect = searchParams.get("redirect");
  const storefrontHome = getStorefrontUrl("/");

  const resolveDestination = (targetUser) => {
    if (
      rawRedirect &&
      rawRedirect.startsWith("/") &&
      !rawRedirect.startsWith("//")
    ) {
      return toAdminHref(rawRedirect, isDedicatedAdminHost);
    }
    const defaultRoute = getFirstAllowedAdminRoute(targetUser);
    return toAdminHref(defaultRoute, isDedicatedAdminHost);
  };

  useEffect(() => {
    if (!hydrated || !isAuthenticated || user?.role !== "admin") return;
    router.replace(resolveDestination(user));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, isAuthenticated, user]);

  useEffect(() => {
    if (step !== "otp" || countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [step, countdown]);

  const currentStepIndex = STEPS.findIndex((item) => item.id === step);
  const cleanPhone = toEnglishDigits(phone).trim();

  const handleResetToPhone = () => {
    setStep("phone");
    setOtpCode("");
    setOtpVerificationToken("");
    setCountdown(0);
    setFormError("");
  };

  const handlePhoneSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!/^09\d{9}$/.test(cleanPhone)) {
      setFormError("شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.");
      return;
    }

    try {
      const res = await requestOtp.mutateAsync({ phone: cleanPhone });
      setOtpCode("");
      setOtpVerificationToken("");
      setCountdown(Number(res?.expiresIn) || 120);
      setStep("otp");
    } catch (err) {
      setFormError(err?.message || "ارسال کد تایید به این شماره امکان‌پذیر نیست.");
    }
  };

  const handleResendOtp = async () => {
    if (countdown > 0 || requestOtp.isPending) return;
    setFormError("");
    try {
      const res = await requestOtp.mutateAsync({ phone: cleanPhone });
      setOtpCode("");
      setCountdown(Number(res?.expiresIn) || 120);
    } catch (err) {
      setFormError(err?.message || "ارسال مجدد کد تایید ناموفق بود.");
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    const cleanOtp = toEnglishDigits(otpCode).trim();
    if (!/^\d{5}$/.test(cleanOtp)) {
      setFormError("کد تایید باید دقیقاً ۵ رقم باشد.");
      return;
    }

    try {
      const res = await verifyOtp.mutateAsync({
        phone: cleanPhone,
        code: cleanOtp,
      });
      setOtpVerificationToken(res?.otpVerificationToken || "");
      setStep("credentials");
    } catch (err) {
      setFormError(err?.message || "کد تایید نامعتبر یا منقضی شده است.");
    }
  };

  const handleCredentialsSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    const cleanUsername = username.trim();
    if (!cleanUsername || !password) {
      setFormError("نام کاربری و رمز عبور خود را کامل وارد کنید.");
      return;
    }

    if (!otpVerificationToken) {
      setFormError("توکن تایید پیامکی موجود نیست؛ لطفاً مراحل را از ابتدا انجام دهید.");
      handleResetToPhone();
      return;
    }

    try {
      const data = await adminLogin.mutateAsync({
        phone: cleanPhone,
        otpVerificationToken,
        username: cleanUsername,
        password,
      });
      router.replace(resolveDestination(data?.user));
    } catch (err) {
      setFormError(err?.message || "ورود به پنل مدیریت ناموفق بود.");
    }
  };

  const applyDemoPreset = (preset) => {
    setPhone(preset.phone);
    setUsername(preset.username);
    setPassword(preset.password);
    setOtpCode("");
    setOtpVerificationToken("");
    setFormError("");
    if (step !== "phone") {
      setStep("phone");
      setCountdown(0);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100/80 px-4 py-8 flex items-center justify-center">
      <div className="w-full max-w-md space-y-5">
        <div className="rounded-3xl bg-white p-6 sm:p-8 shadow-sm space-y-6">
          {/* Header */}
          <div className="flex flex-col items-center text-center gap-3">
            <Logo className="scale-95" />
            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
              <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
              <span>ورود امن مدیران (احراز هویت سه‌مرحله‌ای)</span>
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-semibold text-slate-900">
                پنل مدیریت یدک‌جلوبندی
              </h1>
              <p className="text-xs text-slate-500">
                {step === "phone" && "مرحله اول: شماره موبایل ثبت‌شده مدیر را وارد کنید."}
                {step === "otp" &&
                  `مرحله دوم: کد ۵ رقمی ارسال‌شده به ${formatNumber(cleanPhone)} را وارد کنید.`}
                {step === "credentials" &&
                  "مرحله سوم: نام کاربری و رمز عبور حساب مدیریتی را وارد کنید."}
              </p>
            </div>
          </div>

          {/* 3-Step Indicator */}
          <div className="grid grid-cols-3 gap-2">
            {STEPS.map((item, idx) => {
              const isCompleted = idx < currentStepIndex;
              const isActive = idx === currentStepIndex;
              return (
                <div
                  key={item.id}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-2xl px-2 py-2.5 text-center transition-colors",
                    isCompleted && "bg-emerald-50 text-emerald-700",
                    isActive && "bg-slate-900 text-white",
                    !isCompleted && !isActive && "bg-slate-100 text-slate-500"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold",
                      isCompleted && "bg-emerald-600 text-white",
                      isActive && "bg-amber-500 text-slate-950",
                      !isCompleted && !isActive && "bg-white text-slate-500"
                    )}
                  >
                    {isCompleted ? <Check className="h-3.5 w-3.5" /> : item.number}
                  </span>
                  <span className="text-[11px] font-medium leading-tight">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 leading-relaxed"
            >
              {formError}
            </div>
          )}

          {/* Step 1: Phone */}
          {step === "phone" && (
            <form onSubmit={handlePhoneSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-phone"
                  className="block text-xs font-medium text-slate-700"
                >
                  شماره موبایل مدیر
                </label>
                <div className="relative">
                  <Smartphone className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="admin-phone"
                    type="tel"
                    inputMode="numeric"
                    dir="ltr"
                    autoFocus
                    placeholder="09120000000"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      setFormError("");
                    }}
                    className="h-11 w-full rounded-xl bg-slate-100 pr-10 pl-3.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 outline-none ring-1 ring-transparent focus:bg-white focus:ring-amber-500 transition-all"
                  />
                </div>
              </div>

              <Button
                type="submit"
                variant="accent"
                disabled={requestOtp.isPending}
                className="h-11 w-full gap-2 rounded-xl text-sm font-medium"
              >
                {requestOtp.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>در حال ارسال کد تایید...</span>
                  </>
                ) : (
                  <>
                    <span>دریافت کد تایید پیامکی</span>
                    <ArrowRight className="h-4 w-4 rotate-180" />
                  </>
                )}
              </Button>
            </form>
          )}

          {/* Step 2: OTP */}
          {step === "otp" && (
            <form onSubmit={handleOtpSubmit} className="space-y-4">
              <div className="flex items-center justify-between rounded-xl bg-slate-100 px-3.5 py-2.5 text-xs">
                <span className="text-slate-600">
                  شماره موبایل:{" "}
                  <strong className="font-mono text-slate-900" dir="ltr">
                    {cleanPhone}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={handleResetToPhone}
                  className="font-medium text-amber-700 hover:text-amber-800 transition-colors"
                >
                  ویرایش شماره
                </button>
              </div>

              {USE_MOCK && (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                  <span>
                    کد آزمایشی:{" "}
                    <strong className="font-mono font-semibold" dir="ltr">
                      12345
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpCode("12345");
                      setFormError("");
                    }}
                    className="rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-medium text-slate-950 hover:bg-amber-400 transition-colors"
                  >
                    درج کد تستی
                  </button>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-otp"
                  className="block text-xs font-medium text-slate-700"
                >
                  کد تایید ۵ رقمی
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="admin-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={5}
                    dir="ltr"
                    autoFocus
                    placeholder="12345"
                    value={otpCode}
                    onChange={(e) => {
                      setOtpCode(e.target.value);
                      setFormError("");
                    }}
                    className="h-11 w-full rounded-xl bg-slate-100 pr-10 pl-3.5 text-center font-mono text-base tracking-[0.45em] text-slate-900 placeholder:tracking-normal placeholder:text-slate-400 outline-none ring-1 ring-transparent focus:bg-white focus:ring-amber-500 transition-all"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>
                  {countdown > 0
                    ? `اعتبار کد: ${formatCountdown(countdown)}`
                    : "مهلت کد به پایان رسید"}
                </span>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={countdown > 0 || requestOtp.isPending}
                  className="inline-flex items-center gap-1 font-medium text-slate-700 disabled:text-slate-400 hover:text-amber-700 transition-colors"
                >
                  <RefreshCw
                    className={cn(
                      "h-3.5 w-3.5",
                      requestOtp.isPending && "animate-spin"
                    )}
                  />
                  <span>ارسال مجدد کد</span>
                </button>
              </div>

              <Button
                type="submit"
                variant="accent"
                disabled={verifyOtp.isPending}
                className="h-11 w-full gap-2 rounded-xl text-sm font-medium"
              >
                {verifyOtp.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>در حال بررسی کد...</span>
                  </>
                ) : (
                  <>
                    <span>تایید کد و ادامه</span>
                    <ArrowRight className="h-4 w-4 rotate-180" />
                  </>
                )}
              </Button>
            </form>
          )}

          {/* Step 3: Username & Password */}
          {step === "credentials" && (
            <form onSubmit={handleCredentialsSubmit} className="space-y-4">
              <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>
                    شماره{" "}
                    <strong className="font-mono" dir="ltr">
                      {cleanPhone}
                    </strong>{" "}
                    تایید شد
                  </span>
                </span>
                <button
                  type="button"
                  onClick={handleResetToPhone}
                  className="font-medium text-emerald-900 hover:underline"
                >
                  تغییر شماره
                </button>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-username"
                  className="block text-xs font-medium text-slate-700"
                >
                  نام کاربری مدیر
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="admin-username"
                    type="text"
                    dir="ltr"
                    autoFocus
                    autoComplete="username"
                    placeholder="admin"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      setFormError("");
                    }}
                    className="h-11 w-full rounded-xl bg-slate-100 pr-10 pl-3.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 outline-none ring-1 ring-transparent focus:bg-white focus:ring-amber-500 transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-medium text-slate-700"
                >
                  رمز عبور
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    dir="ltr"
                    autoComplete="current-password"
                    placeholder="••••••"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setFormError("");
                    }}
                    className="h-11 w-full rounded-xl bg-slate-100 pr-10 pl-10 font-mono text-sm text-slate-900 placeholder:text-slate-400 outline-none ring-1 ring-transparent focus:bg-white focus:ring-amber-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                variant="accent"
                disabled={adminLogin.isPending}
                className="h-11 w-full gap-2 rounded-xl text-sm font-medium"
              >
                {adminLogin.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>در حال ورود به پنل...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    <span>ورود به پنل مدیریت</span>
                  </>
                )}
              </Button>
            </form>
          )}

          {/* Demo Admin Presets (Mock Only) */}
          {USE_MOCK && (
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <p className="text-[11px] font-medium text-slate-500">
                حساب‌های آزمایشی مدیران (پرکردن مشخصات برای تست مراحل):
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {DEMO_ADMINS.map((preset) => (
                  <button
                    key={preset.username}
                    type="button"
                    onClick={() => applyDemoPreset(preset)}
                    className={cn(
                      "flex items-center justify-between rounded-xl px-3 py-2 text-xs transition-colors text-right",
                      cleanPhone === preset.phone
                        ? "bg-amber-50 text-amber-900"
                        : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                    )}
                  >
                    <span className="font-medium">{preset.label}</span>
                    <span className="font-mono text-[11px] text-slate-500" dir="ltr">
                      {preset.phone} · {preset.username}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pt-1 text-center">
            {isExternalUrl(storefrontHome) ? (
              <a
                href={storefrontHome}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors"
              >
                <Store className="h-3.5 w-3.5" />
                <span>بازگشت به فروشگاه</span>
              </a>
            ) : (
              <Link
                href={storefrontHome}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors"
              >
                <Store className="h-3.5 w-3.5" />
                <span>بازگشت به فروشگاه</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
