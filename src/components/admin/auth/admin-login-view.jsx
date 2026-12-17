"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { Logo } from "@/components/shared/logo";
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
import { useAdminLogin } from "@/hooks/queries/use-auth";
import { useIsDedicatedAdminHost } from "@/hooks/use-admin-host";
import { useHydrated } from "@/hooks/use-hydrated";
import { getFirstAllowedAdminRoute } from "@/lib/admin-permissions";
import {
  getStorefrontUrl,
  isExternalUrl,
  toAdminHref,
} from "@/lib/admin-routes";
import { toEnglishDigits } from "@/lib/utils";
import { useAuthStore } from "@/store/use-auth-store";

const DEMO_ADMINS = [
  {
    label: "مدیر ارشد",
    username: "admin",
    phone: "09120000000",
    password: "123456",
  },
  {
    label: "مسئول انبار",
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

function resolveSafeAdminTarget(rawRedirect, user, isDedicatedHost) {
  const defaultRoute = toAdminHref(
    getFirstAllowedAdminRoute(user),
    isDedicatedHost
  );

  if (!rawRedirect || typeof rawRedirect !== "string") return defaultRoute;
  const trimmed = rawRedirect.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return defaultRoute;
  if (
    trimmed.startsWith("/login") ||
    trimmed.startsWith("/admin-login") ||
    trimmed.startsWith("/register") ||
    trimmed.startsWith("/verify-otp")
  ) {
    return defaultRoute;
  }

  return toAdminHref(trimmed, isDedicatedHost);
}

export function AdminLoginView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const hydrated = useHydrated();
  const isDedicatedHost = useIsDedicatedAdminHost();

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const adminLogin = useAdminLogin();

  const rawRedirect = searchParams.get("redirect");
  const storefrontHome = getStorefrontUrl("/");

  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (hydrated && isAuthenticated && user?.role === "admin") {
      router.replace(resolveSafeAdminTarget(rawRedirect, user, isDedicatedHost));
    }
  }, [hydrated, isAuthenticated, user, rawRedirect, isDedicatedHost, router]);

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

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanUsername = username.trim();
    const cleanPhone = toEnglishDigits(phone).trim();
    const nextErrors = {};

    if (!cleanUsername) {
      nextErrors.username = "نام کاربری مدیر را وارد کنید.";
    }
    if (!/^09\d{9}$/.test(cleanPhone)) {
      nextErrors.phone = "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.";
    }
    if (!password) {
      nextErrors.password = "رمز عبور را وارد کنید.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setFormError("");
    adminLogin.mutate(
      {
        username: cleanUsername,
        phone: cleanPhone,
        password,
      },
      {
        onSuccess: (data) => {
          router.replace(
            resolveSafeAdminTarget(rawRedirect, data?.user, isDedicatedHost)
          );
        },
        onError: (err) => {
          setFormError(
            err?.message || "مشخصات ورود نامعتبر است یا دسترسی مدیریتی ندارید."
          );
        },
      }
    );
  };

  const fillDemoAdmin = (preset) => {
    setUsername(preset.username);
    setPhone(preset.phone);
    setPassword(preset.password);
    setErrors({});
    setFormError("");
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex justify-center">
          <Logo />
        </div>

        <Card className="border-slate-200 bg-white shadow-sm">
          <CardHeader className="space-y-1.5 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <ShieldCheck className="h-4 w-4 text-accent" />
              <span>بخش مدیریت فروشگاه</span>
            </div>
            <CardTitle className="text-xl font-bold text-slate-900">
              ورود به پنل مدیریت
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm text-slate-500">
              دسترسی ویژه مدیران و اپراتورهای مجاز فروشگاه
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-5 space-y-4">
            <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="admin-login-username" className="text-xs font-medium">
                  نام کاربری
                </Label>
                <Input
                  id="admin-login-username"
                  type="text"
                  autoFocus
                  autoComplete="username"
                  dir="ltr"
                  placeholder="admin"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    clearFieldError("username");
                  }}
                  className="text-right font-mono"
                />
                {errors.username && (
                  <p className="text-xs font-medium text-red-600">{errors.username}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="admin-login-phone" className="text-xs font-medium">
                  شماره موبایل
                </Label>
                <Input
                  id="admin-login-phone"
                  type="tel"
                  inputMode="numeric"
                  dir="ltr"
                  autoComplete="tel"
                  placeholder="09120000000"
                  value={phone}
                  onChange={(e) => {
                    setPhone(
                      toEnglishDigits(e.target.value).replace(/\D/g, "").slice(0, 11)
                    );
                    clearFieldError("phone");
                  }}
                  className="text-right font-mono font-medium"
                />
                {errors.phone && (
                  <p className="text-xs font-medium text-red-600">{errors.phone}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="admin-login-password" className="text-xs font-medium">
                  رمز عبور
                </Label>
                <div className="relative">
                  <Input
                    id="admin-login-password"
                    type={showPassword ? "text" : "password"}
                    dir="ltr"
                    autoComplete="current-password"
                    placeholder="••••••"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearFieldError("password");
                    }}
                    className="text-right pl-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "مخفی کردن رمز عبور" : "نمایش رمز عبور"}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs font-medium text-red-600">{errors.password}</p>
                )}
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                >
                  {formError}
                </p>
              )}

              <div className="space-y-2 pt-1">
                <Button
                  type="submit"
                  size="lg"
                  disabled={adminLogin.isPending}
                  className="w-full h-11 gap-2 bg-slate-900 hover:bg-slate-800 text-white font-medium text-sm"
                >
                  {adminLogin.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>در حال احراز هویت...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" />
                      <span>ورود به پنل مدیریت</span>
                    </>
                  )}
                </Button>

                <Button
                  variant="outline"
                  size="lg"
                  className="w-full h-10 gap-2 border-slate-200 text-xs font-medium text-slate-700"
                  asChild
                >
                  {isExternalUrl(storefrontHome) ? (
                    <a href={storefrontHome}>
                      <ArrowRight className="h-4 w-4" />
                      <span>بازگشت به وب‌سایت فروشگاه</span>
                    </a>
                  ) : (
                    <Link href={storefrontHome}>
                      <ArrowRight className="h-4 w-4" />
                      <span>بازگشت به وب‌سایت فروشگاه</span>
                    </Link>
                  )}
                </Button>
              </div>
            </form>

            {process.env.NEXT_PUBLIC_USE_MOCK !== "false" && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2 text-xs text-slate-600">
                <div className="flex items-center gap-1.5 font-medium text-slate-800">
                  <Info className="h-4 w-4 text-accent shrink-0" />
                  <span>حساب‌های آزمایشی مدیران (حالت ماک)</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {DEMO_ADMINS.map((preset) => (
                    <button
                      key={preset.username}
                      type="button"
                      onClick={() => fillDemoAdmin(preset)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-slate-400 hover:text-slate-900 transition-colors"
                    >
                      {preset.label} ({preset.username})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
