"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useIsDedicatedAdminHost } from "@/hooks/use-admin-host";
import {
  getFirstAllowedAdminRoute,
  hasAdminPermission,
} from "@/lib/admin-permissions";
import {
  getStorefrontUrl,
  isExternalUrl,
  toAdminHref,
} from "@/lib/admin-routes";
import { useAuthStore } from "@/store/use-auth-store";

export function AdminPermissionGuard({ permission, children }) {
  const user = useAuthStore((s) => s.user);
  const isDedicatedAdminHost = useIsDedicatedAdminHost();
  const allowed = hasAdminPermission(user, permission);

  if (!allowed) {
    const rawFallback = getFirstAllowedAdminRoute(user);
    const isStorefrontFallback = rawFallback === "/";
    const targetHref = isStorefrontFallback
      ? getStorefrontUrl("/")
      : toAdminHref(rawFallback, isDedicatedAdminHost);

    return (
      <div className="py-12">
        <div className="mx-auto max-w-lg flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h2 className="mb-2 text-lg font-semibold text-slate-900">
            دسترسی شما به این بخش محدود است
          </h2>
          <p className="mb-6 text-sm leading-relaxed text-slate-500">
            برای دسترسی به این صفحه، سطح دسترسی لازم برای حساب کاربری شما فعال
            نشده است. در صورت نیاز با مدیر ارشد هماهنگ کنید.
          </p>
          <Button asChild variant="accent" className="font-medium text-sm">
            {isExternalUrl(targetHref) ? (
              <a href={targetHref}>
                {isStorefrontFallback ? "بازگشت به فروشگاه" : "ورود به بخش مجاز"}
              </a>
            ) : (
              <Link href={targetHref}>
                {isStorefrontFallback ? "بازگشت به فروشگاه" : "ورود به بخش مجاز"}
              </Link>
            )}
          </Button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
