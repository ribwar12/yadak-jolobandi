import { create } from "zustand";
import { persist } from "zustand/middleware";
import { toast } from "sonner";

export const useWishlistStore = create(
  persist(
    (set, get) => ({
      items: [],

      toggleItem: (product) => {
        if (!product || !product.id) return false;

        const current = get().items;
        const exists = current.some((i) => i.productId === product.id);

        if (exists) {
          set({ items: current.filter((i) => i.productId !== product.id) });
          toast.info("قطعه از علاقه‌مندی‌ها حذف شد");
          return false;
        }

        const snapshot = {
          productId: product.id,
          slug: product.slug,
          title: product.title,
          image: product.images?.[0] || "/images/products/suspension-pack.svg",
          price: Number(product.price) || 0,
          discountPrice: product.discountPrice || null,
          stock: typeof product.stock === "number" ? product.stock : 0,
          isBundle: Boolean(product.isBundle),
          brandName: product.brand?.name || "شرکتی",
          warranty: product.warranty || "۱۲ ماه ضمانت تعویض",
          position: product.position || "",
          sizeOptions: Array.isArray(product.sizeOptions) ? product.sizeOptions : [],
          compatibleCarIds: product.compatibleCarIds || [],
        };

        set({ items: [snapshot, ...current] });
        toast.success("قطعه به علاقه‌مندی‌های شما اضافه شد");
        return true;
      },

      removeItem: (productId) => {
        set({ items: get().items.filter((i) => i.productId !== productId) });
        toast.info("قطعه از علاقه‌مندی‌ها حذف شد");
      },

      clearWishlist: () => set({ items: [] }),
    }),
    {
      name: "yadak_wishlist_storage",
    }
  )
);
