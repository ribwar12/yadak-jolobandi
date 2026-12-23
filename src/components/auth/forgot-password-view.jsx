"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Loader2,
  LockKeyhole,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OtpInput } from "@/components/auth/otp-input";
import {
  useConfirmPasswordReset,
  useRequestPasswordReset,
  useVerifyPasswordResetOtp,
} from "@/hooks/queries/use-auth";
import { useHydrated } from "@/hooks/use-hydrated";
import { getSafeRedirectPath } from "@/lib/auth-redirect";
import { cn, formatNumber, toEnglishDigits } from "@/lib/utils";
import { useAuthStore } from "@/store/use-auth-store";

const STEPS = [
  { key: "phone", label: "۱. شماره موبایل" },
  { key: "otp", label: "۲. کد تایید" },
  { key: "reset", label: "۳. رمز جدید" },
];

function formatCountdown(seconds) {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${formatNumber(mins)}:${String(secs).padStart(2, "0")}`;
}

export function ForgotPasswordView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const hydrated = useHydrated();

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const requestReset = useRequestPasswordReset();
  const verifyResetOtp = useVerifyPasswordResetOtp();
  const confirmReset = useConfirmPasswordReset();

  const safeRedirect = getSafeRedirectPath(searchParams.get("redirect"));
  const initialPhone = toEnglishDigits(searchParams.get("phone") || "")
    .replace(/\D/g, "")
    .slice(0, 11);

  const [step, setStep] = useState("phone");
  const [phone, setPhone] = useState(initialPhone);
  const [otpCode, setOtpCode] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [expiresAt, setExpiresAt] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (hydrated && isAuthenticated) {
      router.replace(safeRedirect);
    }
  }, [hydrated, isAuthenticated, router, safeRedirect]);

  useEffect(() => {
    if (step !== "otp" || !expiresAt) {
      setRemainingSeconds(0);
      return;
    }

    const updateTimer = () => {
      const diff = Math.ceil((expiresAt - Date.now()) / 1000);
      setRemainingSeconds(Math.max(0, diff));
    };

    updateTimer();
    const intervalId = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(intervalId);
  }, [step, expiresAt]);

  const loginHref =
    safeRedirect !== "/"
      ? `/login?redirect=${encodeURIComponent(safeRedirect)}`
      : "/login";

  const clearFieldError = (field) => {
    if (formError) setFormError("");
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleRequestOtp = (e) => {
    e?.preventDefault();
    const cleanPhone = toEnglishDigits(phone).trim();
    if (!/^09\d{9}$/.test(cleanPhone)) {
      setErrors({ phone: "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود." });
      return;
    }

    setErrors({});
    setFormError("");
    requestReset.mutate(
      { phone: cleanPhone },
      {
        onSuccess: (data) => {
          setPhone(cleanPhone);
          setOtpCode("");
          setExpiresAt(Date.now() + (data?.expiresIn || 120) * 1000);
          setStep("otp");
        },
        onError: (err) => {
          setFormError(
            err?.message || "ارسال کد بازیابی انجام نشد. دوباره تلاش کنید."
          );
        },
      }
    );
  };

  const handleVerifyOtp = (codeValue) => {
    const cleanCode = toEnglishDigits(codeValue ?? otpCode).trim();
    if (cleanCode.length !== 5) {
      setFormError("لطفاً کد تایید ۵ رقمی را کامل وارد کنید.");
      return;
    }

    setFormError("");
    verifyResetOtp.mutate(
      { phone, code: cleanCode },
      {
        onSuccess: (data) => {
          setResetToken(data?.resetToken || "");
          setStep("reset");
        },
        onError: (err) => {
          setFormError(err?.message || "کد تایید واردشده نامعتبر است.");
        },
      }
    );
  };

  const handleConfirmReset = (e) => {
    e.preventDefault();
    const nextErrors = {};

    if (!newPassword || newPassword.length < 6) {
      nextErrors.newPassword = "رمز عبور جدید باید حداقل ۶ کاراکتر باشد.";
    }
    if (!confirmNewPassword) {
      nextErrors.confirmNewPassword = "تکرار رمز عبور جدید را وارد کنید.";
    } else if (newPassword !== confirmNewPassword) {
      nextErrors.confirmNewPassword = "رمز عبور جدید و تکرار آن یکسان نیستند.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setFormError("");
    confirmReset.mutate(
      {
        phone,
        resetToken,
        newPassword,
        confirmNewPassword,
      },
      {
        onSuccess: () => {
          setStep("done");
        },
        onError: (err) => {
          setFormError(err?.message || "تغییر رمز عبور ناموفق بود.");
        },
      }
    );
  };

  const currentStepIndex = STEPS.findIndex((s) => s.key === step);

  if (step === "done") {
    return (
      <Card className="border-slate-200 bg-white shadow-md">
        <CardHeader className="space-y-3 pb-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl font-black text-slate-900">
            رمز عبور شما با موفقیت تغییر یافت
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            اکنون می‌توانید با نام کاربری، شماره موبایل{" "}
            <strong dir="ltr" className="font-mono text-slate-900">
              {phone}
            </strong>{" "}
            و رمز عبور جدید وارد حساب خود شوید.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-2.5">
          <Button
            variant="accent"
            size="lg"
            className="w-full h-11 font-extrabold text-sm shadow-sm"
            asChild
          >
            <Link href={loginHref}>ورود با رمز جدید</Link>
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="w-full h-10 gap-2 border-slate-200 text-xs font-bold text-slate-700"
            asChild
          >
            <Link href="/">
              <ArrowRight className="h-4 w-4" />
              <span>بازگشت به فروشگاه</span>
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-slate-200 bg-white shadow-md">
      <CardHeader className="space-y-4 pb-4">
        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 text-[11px] font-bold">
          {STEPS.map((item, idx) => {
            const isActive = item.key === step;
            const isDone = idx < currentStepIndex;
            return (
              <div
                key={item.key}
                className={cn(
                  "rounded-lg py-1.5 text-center transition-colors",
                  isActive
                    ? "bg-white text-accent shadow-sm"
                    : isDone
                      ? "text-emerald-700"
                      : "text-slate-500"
                )}
              >
                {item.label}
              </div>
            );
          })}
        </div>

        <div className="space-y-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-accent">
            {step === "otp" ? (
              <KeyRound className="h-6 w-6" />
            ) : (
              <LockKeyhole className="h-6 w-6" />
            )}
          </div>
          <CardTitle className="text-xl font-black text-slate-900">
            {step === "phone"
              ? "بازیابی رمز عبور"
              : step === "otp"
                ? "کد تایید پیامکی"
                : "تعیین رمز عبور جدید"}
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            {step === "phone" ? (
              "شماره موبایل ثبت‌شده در حساب خود را وارد کنید تا کد تایید بازیابی ارسال شود."
            ) : step === "otp" ? (
              <>
                کد ۵ رقمی به شماره{" "}
                <strong dir="ltr" className="font-mono text-slate-900">
                  {phone}
                </strong>{" "}
                ارسال شد.
              </>
            ) : (
              "رمز عبور جدید حساب کاربری خود را وارد و تکرار کنید."
            )}
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {step === "phone" && (
          <form onSubmit={handleRequestOtp} className="space-y-3.5" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="reset-phone" className="text-xs font-bold">
                شماره موبایل
              </Label>
              <Input
                id="reset-phone"
                type="tel"
                inputMode="numeric"
                dir="ltr"
                autoFocus
                autoComplete="tel"
                placeholder="09123456789"
                value={phone}
                onChange={(e) => {
                  setPhone(
                    toEnglishDigits(e.target.value)
                      .replace(/\D/g, "")
                      .slice(0, 11)
                  );
                  clearFieldError("phone");
                }}
                className="text-right font-mono font-semibold"
              />
              {errors.phone && (
                <p className="text-[11px] font-bold text-red-600">
                  {errors.phone}
                </p>
              )}
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-600"
              >
                {formError}
              </p>
            )}

            <div className="space-y-2 pt-1">
              <Button
                type="submit"
                variant="accent"
                size="lg"
                disabled={requestReset.isPending}
                className="w-full h-11 gap-2 font-extrabold text-sm shadow-sm"
              >
                {requestReset.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>در حال ارسال کد...</span>
                  </>
                ) : (
                  <span>ارسال کد تایید</span>
                )}
              </Button>

              <Button
                variant="outline"
                size="lg"
                className="w-full h-10 gap-2 border-slate-200 text-xs font-bold text-slate-700"
                asChild
              >
                <Link href={loginHref}>
                  <ArrowRight className="h-4 w-4" />
                  <span>بازگشت به صفحه ورود</span>
                </Link>
              </Button>
            </div>

            {process.env.NEXT_PUBLIC_USE_MOCK !== "false" && (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-orange-50/70 px-3 py-2 text-[11px] text-slate-700">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Info className="h-4 w-4 text-accent shrink-0" />
                  <span className="truncate">
                    شماره تستی: <strong className="font-mono">09123456789</strong>
                  </span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-[11px] font-bold bg-white shrink-0"
                  onClick={() => {
                    setPhone("09123456789");
                    setErrors({});
                    setFormError("");
                  }}
                >
                  پر کردن
                </Button>
              </div>
            )}
          </form>
        )}

        {step === "otp" && (
          <div className="space-y-4">
            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setStep("phone");
                  setOtpCode("");
                  setFormError("");
                }}
                className="text-xs font-bold text-accent hover:underline"
              >
                ویرایش شماره موبایل
              </button>
            </div>

            <OtpInput
              length={5}
              value={otpCode}
              onChange={(val) => {
                setOtpCode(val);
                if (formError) setFormError("");
              }}
              onComplete={handleVerifyOtp}
              disabled={verifyResetOtp.isPending}
              hasError={Boolean(formError)}
            />

            {formError && (
              <p
                role="alert"
                className="text-center text-xs font-bold text-red-600 bg-red-50 rounded-lg py-2 px-3"
              >
                {formError}
              </p>
            )}

            <Button
              type="button"
              variant="accent"
              size="lg"
              disabled={verifyResetOtp.isPending || otpCode.length !== 5}
              onClick={() => handleVerifyOtp(otpCode)}
              className="w-full h-11 gap-2 font-extrabold text-sm shadow-sm"
            >
              {verifyResetOtp.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>در حال بررسی کد...</span>
                </>
              ) : (
                <span>تایید کد و ادامه</span>
              )}
            </Button>

            <div className="text-center text-xs text-slate-500">
              {remainingSeconds > 0 ? (
                <span>
                  ارسال مجدد کد تا{" "}
                  <strong className="font-mono text-slate-800 tabular-nums">
                    {formatCountdown(remainingSeconds)}
                  </strong>{" "}
                  دیگر
                </span>
              ) : (
                <button
                  type="button"
                  disabled={requestReset.isPending}
                  onClick={handleRequestOtp}
                  className="inline-flex items-center gap-1.5 font-bold text-accent hover:underline disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>ارسال مجدد کد تایید</span>
                </button>
              )}
            </div>

            {process.env.NEXT_PUBLIC_USE_MOCK !== "false" && (
              <p className="text-center text-[11px] text-slate-500 bg-slate-50 rounded-lg py-2 px-3">
                در حالت آزمایشی کد تایید{" "}
                <strong className="font-mono text-slate-800">12345</strong> است.
              </p>
            )}
          </div>
        )}

        {step === "reset" && (
          <form onSubmit={handleConfirmReset} className="space-y-3.5" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="reset-new-password" className="text-xs font-bold">
                رمز عبور جدید
              </Label>
              <div className="relative">
                <Input
                  id="reset-new-password"
                  type={showNewPassword ? "text" : "password"}
                  dir="ltr"
                  autoFocus
                  autoComplete="new-password"
                  placeholder="حداقل ۶ کاراکتر"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    clearFieldError("newPassword");
                  }}
                  className="text-right pl-10"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label={
                    showNewPassword ? "مخفی کردن رمز عبور" : "نمایش رمز عبور"
                  }
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showNewPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.newPassword && (
                <p className="text-[11px] font-bold text-red-600">
                  {errors.newPassword}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="reset-confirm-password"
                className="text-xs font-bold"
              >
                تکرار رمز عبور جدید
              </Label>
              <div className="relative">
                <Input
                  id="reset-confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  dir="ltr"
                  autoComplete="new-password"
                  placeholder="تکرار رمز عبور جدید"
                  value={confirmNewPassword}
                  onChange={(e) => {
                    setConfirmNewPassword(e.target.value);
                    clearFieldError("confirmNewPassword");
                  }}
                  className="text-right pl-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword
                      ? "مخفی کردن تکرار رمز عبور"
                      : "نمایش تکرار رمز عبور"
                  }
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.confirmNewPassword && (
                <p className="text-[11px] font-bold text-red-600">
                  {errors.confirmNewPassword}
                </p>
              )}
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-600"
              >
                {formError}
              </p>
            )}

            <div className="space-y-2 pt-1">
              <Button
                type="submit"
                variant="accent"
                size="lg"
                disabled={confirmReset.isPending}
                className="w-full h-11 gap-2 font-extrabold text-sm shadow-sm"
              >
                {confirmReset.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>در حال ذخیره رمز جدید...</span>
                  </>
                ) : (
                  <span>ثبت رمز عبور جدید</span>
                )}
              </Button>

              <Button
                variant="outline"
                size="lg"
                className="w-full h-10 gap-2 border-slate-200 text-xs font-bold text-slate-700"
                asChild
              >
                <Link href={loginHref}>
                  <ArrowRight className="h-4 w-4" />
                  <span>بازگشت به صفحه ورود</span>
                </Link>
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
