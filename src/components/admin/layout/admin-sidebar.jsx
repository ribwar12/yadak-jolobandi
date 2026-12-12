"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  CarFront,
  ExternalLink,
  FileText,
  History,
  Image as ImageIcon,
  ImagePlus,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  Package,
  Percent,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Users,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/shared/logo";
import { useAdminDashboard } from "@/hooks/queries/use-admin";
import { getAdminRoleMeta, hasAdminPermission } from "@/lib/admin-permissions";
import { cn, formatNumber } from "@/lib/utils";
import { useAuthStore } from "@/store/use-auth-store";

export const ADMIN_NAV_ITEMS = [
  {
    href: "/admin",
    label: "پیشخوان و مانیتورینگ",
    icon: LayoutDashboard,
    permission: "dashboard:view",
    exact: true,
  },
  {
    href: "/admin/quick-pricing",
    label: "ویرایش سریع قیمت و انبار",
    icon: Zap,
    permission: "pricing:manage",
    badgeText: "فوری",
    badgeClass: "bg-orange-500/20 text-orange-300 border-orange-500/30",
  },
  {
    href: "/admin/products",
    label: "محصولات و پک‌ها",
    icon: Package,
    permission: "products:manage",
  },
  {
    href: "/admin/media",
    label: "کتابخانه رسانه",
    icon: ImagePlus,
    permission: "media:manage",
  },
  {
    href: "/admin/orders",
    label: "سفارش‌ها و ارسال",
    icon: ShoppingBag,
    permission: "orders:manage",
    showOrderCount: true,
  },
  {
    href: "/admin/discounts",
    label: "تخفیف‌ها و کد تخفیف",
    icon: Percent,
    permission: "discounts:manage",
  },
  {
    href: "/admin/reviews",
    label: "نظرات مشتریان",
    icon: MessageSquareText,
    permission: "reviews:manage",
    showPendingReviewCount: true,
  },
  {
    href: "/admin/catalog",
    label: "خودروها، دسته‌ها و برندها",
    icon: CarFront,
    permission: "catalog:manage",
  },
  {
    href: "/admin/customers",
    label: "مشتریان و همکاران",
    icon: Users,
    permission: "customers:view",
  },
  {
    href: "/admin/banners",
    label: "بنرها و اسلایدر اصلی",
    icon: ImageIcon,
    permission: "banners:manage",
  },
  {
    href: "/admin/blog",
    label: "مقالات و راهنمای فنی",
    icon: FileText,
    permission: "blog:manage",
  },
  {
    href: "/admin/reports",
    label: "گزارش فروش و مالی",
    icon: BarChart3,
    permission: "reports:view",
  },
  {
    href: "/admin/audit-logs",
    label: "لاگ فعالیت مدیران",
    icon: History,
    permission: "audit:view",
  },
  {
    href: "/admin/admins",
    label: "مدیران و سطوح دسترسی",
    icon: ShieldCheck,
    permission: "admins:manage",
  },
  {
    href: "/admin/settings",
    label: "تنظیمات و پیامک‌ها",
    icon: Settings,
    permission: "settings:manage",
  },
];

export function AdminSidebar({ onNavigate = undefined }) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const { data: dashboard } = useAdminDashboard();

  const pendingOrdersCount = dashboard?.kpis?.pendingProcessingCount || 0;
  const pendingReviewsCount = dashboard?.kpis?.pendingReviewsCount || 0;
  const roleMeta = getAdminRoleMeta(user?.adminRole || "super_admin");
  const visibleNavItems = ADMIN_NAV_ITEMS.filter((item) =>
    hasAdminPermission(user, item.permission)
  );

  const handleLogout = () => {
    logout();
    toast.info("از پنل مدیریت خارج شدید");
    if (onNavigate) onNavigate();
    router.push("/");
  };

  return (
    <div className="flex h-full flex-col bg-slate-900 text-slate-200 select-none">
      <div className="border-b border-slate-800 px-5 py-4">
        <Logo variant="dark" />
        <p className="mt-2 text-xs font-medium text-slate-400">
          پیشخوان مدیریت انبار، قیمت‌گذاری و سفارش‌ها
        </p>
      </div>

      <div className="mx-3 mt-3 rounded-xl border border-slate-800 bg-slate-800/60 px-3.5 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white">
              {user?.fullName || user?.username || "مدیر فروشگاه"}
            </p>
            <p dir="ltr" className="text-xs font-mono text-slate-400 text-right mt-0.5">
              {user?.phone}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-400 border border-emerald-500/25 shrink-0">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            آنلاین
          </span>
        </div>
        <div className="mt-2 pt-2 border-t border-slate-700/70">
          <span className="inline-block text-xs font-semibold text-orange-300">
            {roleMeta.label}
          </span>
        </div>
      </div>

      <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.exact
            ? pathname === item.href
            : pathname?.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 text-sm font-semibold transition-colors",
                isActive
                  ? "bg-accent/15 text-orange-300 border-r-2 border-accent font-bold"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              )}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isActive ? "text-orange-400" : "text-slate-400"
                  )}
                />
                <span className="truncate">{item.label}</span>
              </span>

              {item.badgeText && (
                <span
                  className={cn(
                    "rounded border px-2 py-0.5 text-xs font-bold shrink-0",
                    item.badgeClass
                  )}
                >
                  {item.badgeText}
                </span>
              )}

              {item.showOrderCount && pendingOrdersCount > 0 && (
                <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-extrabold text-white tabular-nums shrink-0">
                  {formatNumber(pendingOrdersCount)}
                </span>
              )}

              {item.showPendingReviewCount && pendingReviewsCount > 0 && (
                <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-extrabold text-slate-950 tabular-nums shrink-0">
                  {formatNumber(pendingReviewsCount)}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-3 space-y-1.5">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center justify-between rounded-lg border border-slate-700/80 bg-slate-800/50 px-3.5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
        >
          <span>مشاهده نمای فروشگاه</span>
          <ExternalLink className="h-4 w-4 text-slate-400" />
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-bold text-red-400 hover:bg-red-500/10 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          <span>خروج از حساب مدیر</span>
        </button>
      </div>
    </div>
  );
}
