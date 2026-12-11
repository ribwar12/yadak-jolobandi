"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { AccountSidebar } from "@/components/storefront/profile/account-sidebar";
import { OverviewSection } from "@/components/storefront/profile/overview-section";
import { OrdersSection } from "@/components/storefront/profile/orders-section";
import { AddressesSection } from "@/components/storefront/profile/addresses-section";
import { PersonalInfoSection } from "@/components/storefront/profile/personal-info-section";
import { WishlistSection } from "@/components/storefront/profile/wishlist-section";
import { CartSection } from "@/components/storefront/profile/cart-section";
import { SecuritySection } from "@/components/storefront/profile/security-section";
import { useAddresses, useProfile } from "@/hooks/queries/use-auth";
import { useMyOrders } from "@/hooks/queries/use-orders";
import { useHydrated } from "@/hooks/use-hydrated";
import { useAuthStore } from "@/store/use-auth-store";
import { useCartStore } from "@/store/use-cart-store";
import { useWishlistStore } from "@/store/use-wishlist-store";

const VALID_TABS = new Set([
  "overview",
  "orders",
  "addresses",
  "personal",
  "wishlist",
  "cart",
  "security",
]);

function normalizeTab(rawTab) {
  if (rawTab === "account") return "personal";
  if (VALID_TABS.has(rawTab)) return rawTab;
  return "overview";
}

export function ProfileView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const hydrated = useHydrated();

  const activeTab = normalizeTab(searchParams.get("tab"));

  const storeUser = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const { data: profileUser } = useProfile();
  const { data: orders = [], isLoading: ordersLoading } = useMyOrders();
  const { data: addresses = [] } = useAddresses();

  const cartItems = useCartStore((s) => s.items);
  const wishlistItems = useWishlistStore((s) => s.items);

  const user = profileUser || storeUser;

  const handleSelectTab = useCallback(
    (tabKey) => {
      const normalized = normalizeTab(tabKey);
      const url =
        normalized === "overview"
          ? pathname
          : `${pathname}?tab=${encodeURIComponent(normalized)}`;
      router.replace(url, { scroll: false });
    },
    [pathname, router]
  );

  const handleLogout = useCallback(() => {
    logout();
    toast.info("از حساب کاربری خارج شدید");
    router.replace("/");
  }, [logout, router]);

  const counts = {
    orders: orders.length,
    addresses: addresses.length,
    wishlist: hydrated ? wishlistItems.length : 0,
    cart: hydrated
      ? cartItems.reduce((sum, item) => sum + (item.quantity || 0), 0)
      : 0,
  };

  return (
    <div className="container mx-auto px-4 py-6 sm:py-8">
      <div className="lg:grid lg:grid-cols-12 lg:gap-6 items-start space-y-5 lg:space-y-0">
        {/* سایدبار منوی حساب کاربری */}
        <div className="lg:col-span-3 lg:sticky lg:top-32">
          <AccountSidebar
            user={user}
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            onLogout={handleLogout}
            counts={counts}
          />
        </div>

        {/* محتوای بخش فعال */}
        <div className="lg:col-span-9">
          {activeTab === "overview" && (
            <OverviewSection user={user} onSelectTab={handleSelectTab} />
          )}
          {activeTab === "orders" && (
            <OrdersSection orders={orders} isLoading={ordersLoading} />
          )}
          {activeTab === "addresses" && <AddressesSection user={user} />}
          {activeTab === "personal" && <PersonalInfoSection user={user} />}
          {activeTab === "wishlist" && <WishlistSection />}
          {activeTab === "cart" && <CartSection />}
          {activeTab === "security" && <SecuritySection />}
        </div>
      </div>
    </div>
  );
}
