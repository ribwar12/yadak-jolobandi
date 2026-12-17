"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  CarFront,
  ChevronDown,
  ExternalLink,
  FileText,
  History,
  Image as ImageIcon,
  ImagePlus,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  Package,
  PanelRightClose,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Users,
  Warehouse,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/shared/logo";
import { useAdminDashboard } from "@/hooks/queries/use-admin";
import { useIsDedicatedAdminHost } from "@/hooks/use-admin-host";
import { hasAdminPermission } from "@/lib/admin-permissions";
import {
  getStorefrontUrl,
  isExternalUrl,
  toAdminHref,
  toInternalAdminPath,
} from "@/lib/admin-routes";
import { cn, formatNumber } from "@/lib/utils";
import { useAuthStore } from "@/store/use-auth-store";

export const ADMIN_NAV_GROUPS = [
  {
    key: "daily",
    label: "کارهای روزانه",
    collapsible: false,
    defaultOpen: true,
    items: [
      {
        href: "/admin",
        label: "پیشخوان و مانیتورینگ",
        icon: LayoutDashboard,
        permission: "dashboard:view",
        exact: true,
      },
      {
        href: "/admin/orders",
        label: "مدیریت سفارش‌ها",
        icon: ShoppingBag,
        permission: "orders:manage",
        showOrderCount: true,
      },
      {
        href: "/admin/inventory",
        label: "مدیریت انبار",
        icon: Warehouse,
        permission: "pricing:manage",
      },
    ],
  },
  {
    key: "catalog",
    label: "کالا و فروش",
    collapsible: true,
    defaultOpen: true,
    items: [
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
        href: "/admin/catalog",
        label: "خودروها، دسته‌ها و برندها",
        icon: CarFront,
        permission: "catalog:manage",
      },
    ],
  },
  {
    key: "content",
    label: "مشتری و محتوا",
    collapsible: true,
    defaultOpen: false,
    items: [
      {
        href: "/admin/customers",
        label: "مشتریان",
        icon: Users,
        permission: "customers:view",
      },
      {
        href: "/admin/reviews",
        label: "نظرات مشتریان",
        icon: MessageSquareText,
        permission: "reviews:manage",
        showPendingReviewCount: true,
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
    ],
  },
  {
    key: "system",
    label: "گزارش و سیستم",
    collapsible: true,
    defaultOpen: false,
    items: [
      {
        href: "/admin/reports",
        label: "گزارش فروش و مالی",
        icon: BarChart3,
        permission: "reports:view",
      },
      {
        href: "/admin/admins",
        label: "مدیران و سطوح دسترسی",
        icon: ShieldCheck,
        permission: "admins:manage",
      },
      {
        href: "/admin/audit-logs",
        label: "لاگ فعالیت مدیران",
        icon: History,
        permission: "audit:view",
      },
      {
        href: "/admin/settings",
        label: "تنظیمات و پیامک‌ها",
        icon: Settings,
        permission: "settings:manage",
      },
    ],
  },
];

export const ADMIN_NAV_ITEMS = ADMIN_NAV_GROUPS.flatMap((group) => group.items);

function isItemActive(pathname, item) {
  const normalized = toInternalAdminPath(pathname);
  return item.exact ? normalized === item.href : Boolean(normalized?.startsWith(item.href));
}

export function AdminSidebar({
  onNavigate = undefined,
  onCloseDesktop = undefined,
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isDedicatedAdminHost = useIsDedicatedAdminHost();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const { data: dashboard } = useAdminDashboard();
  const storefrontHome = getStorefrontUrl("/");

  const pendingOrdersCount = dashboard?.kpis?.pendingProcessingCount || 0;
  const pendingReviewsCount = dashboard?.kpis?.pendingReviewsCount || 0;

  const visibleGroups = useMemo(
    () =>
      ADMIN_NAV_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) => hasAdminPermission(user, item.permission)),
      })).filter((group) => group.items.length > 0),
    [user]
  );

  const totalVisibleItems = useMemo(
    () => visibleGroups.reduce((sum, g) => sum + g.items.length, 0),
    [visibleGroups]
  );

  const [openGroups, setOpenGroups] = useState(() => {
    const initial = {};
    ADMIN_NAV_GROUPS.forEach((group) => {
      const hasActive = group.items.some((item) => isItemActive(pathname, item));
      initial[group.key] = !group.collapsible || group.defaultOpen || hasActive;
    });
    return initial;
  });

  useEffect(() => {
    setOpenGroups((prev) => {
      let changed = false;
      const next = { ...prev };
      visibleGroups.forEach((group) => {
        const shouldAutoOpen =
          !group.collapsible ||
          totalVisibleItems <= 6 ||
          group.items.some((item) => isItemActive(pathname, item));
        if (shouldAutoOpen && !next[group.key]) {
          next[group.key] = true;
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [pathname, visibleGroups, totalVisibleItems]);

  const toggleGroup = (key) => {
    setOpenGroups((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleLogout = () => {
    logout();
    toast.info("از پنل مدیریت خارج شدید");
    if (onNavigate) onNavigate();
    router.push(toAdminHref("/admin-login", isDedicatedAdminHost));
  };

  return (
    <div className="flex h-full flex-col bg-slate-900 text-slate-200 select-none">
      <div className="border-b border-slate-800 px-5 py-4 flex items-center justify-between gap-2">
        <Logo variant="dark" />
        {onCloseDesktop && (
          <button
            type="button"
            onClick={onCloseDesktop}
            aria-label="بستن منوی کناری"
            title="بستن منو"
            className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors shrink-0"
          >
            <PanelRightClose className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="mx-3 mt-3 rounded-xl border border-slate-800 bg-slate-800/60 px-3.5 py-3">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-semibold text-white min-w-0">
            {user?.fullName || user?.username || "مدیر فروشگاه"}
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-400 shrink-0">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            آنلاین
          </span>
        </div>
      </div>

      <nav className="flex-1 space-y-3 overflow-y-auto px-3 py-4">
        {visibleGroups.map((group, groupIdx) => {
          const isOpen =
            !group.collapsible || totalVisibleItems <= 6 || Boolean(openGroups[group.key]);
          const groupPendingCount = group.items.reduce((acc, item) => {
            if (item.showOrderCount) return acc + pendingOrdersCount;
            if (item.showPendingReviewCount) return acc + pendingReviewsCount;
            return acc;
          }, 0);

          return (
            <div
              key={group.key}
              className={cn(groupIdx > 0 && "border-t border-slate-800/80 pt-3")}
            >
              {group.collapsible ? (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.key)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between px-3 pb-1.5 text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <span>{group.label}</span>
                    {!isOpen && groupPendingCount > 0 && (
                      <span className="rounded-full bg-amber-500/90 px-2 py-0.5 text-xs font-medium text-slate-950 tabular-nums">
                        {formatNumber(groupPendingCount)}
                      </span>
                    )}
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 text-slate-500 transition-transform duration-200",
                      isOpen && "rotate-180 text-slate-300"
                    )}
                  />
                </button>
              ) : (
                <div className="px-3 pb-1.5 text-xs font-medium text-slate-400">
                  {group.label}
                </div>
              )}

              {isOpen && (
                <div className="space-y-1 mt-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = isItemActive(pathname, item);

                    return (
                      <Link
                        key={item.href}
                        href={toAdminHref(item.href, isDedicatedAdminHost)}
                        onClick={onNavigate}
                        className={cn(
                          "flex items-center justify-between gap-2 rounded-lg px-3.5 py-2 text-sm transition-colors",
                          isActive
                            ? "bg-slate-800 text-white font-medium"
                            : "font-normal text-slate-300 hover:bg-slate-800 hover:text-white"
                        )}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={cn(
                              "h-4 w-4 shrink-0",
                              isActive ? "text-white" : "text-slate-400"
                            )}
                          />
                          <span className="truncate">{item.label}</span>
                        </span>

                        {item.badgeText && (
                          <span
                            className={cn(
                              "rounded border px-2 py-0.5 text-xs font-medium shrink-0",
                              item.badgeClass
                            )}
                          >
                            {item.badgeText}
                          </span>
                        )}

                        {item.showOrderCount && pendingOrdersCount > 0 && (
                          <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-white tabular-nums shrink-0">
                            {formatNumber(pendingOrdersCount)}
                          </span>
                        )}

                        {item.showPendingReviewCount && pendingReviewsCount > 0 && (
                          <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-medium text-slate-950 tabular-nums shrink-0">
                            {formatNumber(pendingReviewsCount)}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-3 space-y-1.5">
        {isExternalUrl(storefrontHome) ? (
          <a
            href={storefrontHome}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onNavigate}
            className="flex items-center justify-between rounded-lg border border-slate-700/80 bg-slate-800/50 px-3.5 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <span>مشاهده نمای فروشگاه</span>
            <ExternalLink className="h-4 w-4 text-slate-400" />
          </a>
        ) : (
          <Link
            href={storefrontHome}
            onClick={onNavigate}
            className="flex items-center justify-between rounded-lg border border-slate-700/80 bg-slate-800/50 px-3.5 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <span>مشاهده نمای فروشگاه</span>
            <ExternalLink className="h-4 w-4 text-slate-400" />
          </Link>
        )}

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-medium text-red-400 hover:bg-red-500/10 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          <span>خروج از حساب مدیر</span>
        </button>
      </div>
    </div>
  );
}
