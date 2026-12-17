"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, LogIn, LogOut, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminLogin } from "@/hooks/queries/use-auth";
import { useIsDedicatedAdminHost } from "@/hooks/use-admin-host";
import { useHydrated } from "@/hooks/use-hydrated";
import {
  getStorefrontUrl,
  isExternalUrl,
  toAdminHref,
} from "@/lib/admin-routes";
import { authService } from "@/services/auth.service";
import { useAuthStore } from "@/store/use-auth-store";

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== "false";

function DefaultGuardSkeleton() {
  return (
    <div className="container mx-auto px-4 py-8 space-y-4">
      <Skeleton className="h-8 w-52" />
      <Skeleton className="h-44 w-full rounded-2xl" />
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  );
}

export function AuthGuard({ children, requiredRole = null, fallback = null }) {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useHydrated();
  const isDedicatedAdminHost = useIsDedicatedAdminHost();

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const adminLogin = useAdminLogin();
  const [quickLoginLoading, setQuickLoginLoading] = useState(false);

  const isAdminGuard = requiredRole === "admin";
  const loginBasePath = isAdminGuard
    ? toAdminHref("/admin-login", isDedicatedAdminHost)
    : "/login";

  useEffect(() => {
    if (!hydrated || isAuthenticated) return;

    const search =
      typeof window !== "undefined" ? window.location.search || "" : "";
    const fullPath = `${pathname || "/"}${search}`;
    const shouldIncludeRedirect =
      !isAdminGuard || (pathname !== "/" && pathname !== "/admin");
    const targetLogin = shouldIncludeRedirect
      ? `${loginBasePath}?redirect=${encodeURIComponent(fullPath)}`
      : loginBasePath;

    router.replace(targetLogin);
  }, [
    hydrated,
    isAuthenticated,
    isAdminGuard,
    loginBasePath,
    pathname,
    router,
  ]);

  if (!hydrated || !isAuthenticated) {
    return fallback || <DefaultGuardSkeleton />;
  }

  const hasAccess =
    !requiredRole ||
    user?.role === requiredRole ||
    user?.role === "admin";

  if (!hasAccess) {
    const storefrontHome = getStorefrontUrl("/");
    const isQuickPending = quickLoginLoading || adminLogin.isPending;

    const handleQuickAdminLogin = async () => {
      if (isQuickPending) return;
      setQuickLoginLoading(true);
      try {
        const otpRes = await authService.adminRequestOtp({
          phone: "09120000000",
        });
        const verifyRes = await authService.adminVerifyOtp({
          phone: "09120000000",
          code: otpRes?.mockOtpCode || "12345",
        });
        await adminLogin.mutateAsync({
          username: "admin",
          phone: "09120000000",
          password: "123456",
          otpVerificationToken: verifyRes?.otpVerificationToken,
        });
      } catch {
        // Login mutation surfaces its own error toast on failure
      } finally {
        setQuickLoginLoading(false);
      }
    };

    const handleSwitchAccount = () => {
      const target = pathname || toAdminHref("/admin", isDedicatedAdminHost);
      logout();
      router.replace(`${loginBasePath}?redirect=${encodeURIComponent(target)}`);
    };

    return (
      <div className="container mx-auto px-4 py-12">
        <div className="mx-auto max-w-lg flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h2 className="mb-2 text-lg font-semibold text-slate-900">
            دسترسی محدود به این صفحه
          </h2>
          <p className="mb-6 text-xs sm:text-sm leading-relaxed text-slate-500">
            حساب کاربری فعلی شما (
            <strong className="text-slate-700">
              {user?.fullName || user?.username || user?.phone}
            </strong>
            ) مجوز مشاهده این بخش را ندارد.
          </p>

          <div className="flex w-full flex-col gap-2.5">
            {isAdminGuard && USE_MOCK && (
              <Button
                type="button"
                variant="accent"
                onClick={handleQuickAdminLogin}
                disabled={isQuickPending}
                className="w-full gap-2 font-medium"
              >
                {isQuickPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogIn className="h-4 w-4" />
                )}
                <span>ورود سریع با حساب مدیر (آزمایشی)</span>
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              onClick={handleSwitchAccount}
              disabled={isQuickPending}
              className="w-full gap-2 font-medium"
            >
              <LogOut className="h-4 w-4" />
              <span>خروج و ورود با حساب دیگر</span>
            </Button>

            <Button variant="ghost" asChild className="w-full font-medium text-slate-600">
              {isExternalUrl(storefrontHome) ? (
                <a href={storefrontHome}>بازگشت به فروشگاه</a>
              ) : (
                <Link href={storefrontHome}>بازگشت به فروشگاه</Link>
              )}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
