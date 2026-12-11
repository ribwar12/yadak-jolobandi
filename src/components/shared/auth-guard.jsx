"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, LogIn, LogOut, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLogin } from "@/hooks/queries/use-auth";
import { useHydrated } from "@/hooks/use-hydrated";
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

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const login = useLogin();

  useEffect(() => {
    if (!hydrated || isAuthenticated) return;

    const search =
      typeof window !== "undefined" ? window.location.search || "" : "";
    const fullPath = `${pathname || "/"}${search}`;
    router.replace(`/login?redirect=${encodeURIComponent(fullPath)}`);
  }, [hydrated, isAuthenticated, pathname, router]);

  if (!hydrated || !isAuthenticated) {
    return fallback || <DefaultGuardSkeleton />;
  }

  const hasAccess =
    !requiredRole ||
    user?.role === requiredRole ||
    user?.role === "admin";

  if (!hasAccess) {
    const handleQuickAdminLogin = () => {
      login.mutate({
        username: "admin",
        phone: "09120000000",
        password: "123456",
      });
    };

    const handleSwitchAccount = () => {
      const target = pathname || "/admin";
      logout();
      router.replace(`/login?redirect=${encodeURIComponent(target)}`);
    };

    return (
      <div className="container mx-auto px-4 py-12">
        <div className="mx-auto max-w-lg flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600 border border-amber-200">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h2 className="mb-2 text-lg font-black text-slate-900">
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
            {requiredRole === "admin" && USE_MOCK && (
              <Button
                type="button"
                variant="accent"
                onClick={handleQuickAdminLogin}
                disabled={login.isPending}
                className="w-full gap-2 font-extrabold"
              >
                {login.isPending ? (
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
              disabled={login.isPending}
              className="w-full gap-2 font-bold"
            >
              <LogOut className="h-4 w-4" />
              <span>خروج و ورود با حساب دیگر</span>
            </Button>

            <Button variant="ghost" asChild className="w-full font-semibold text-slate-600">
              <Link href="/">بازگشت به فروشگاه</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
