import { ProductDetailView } from "@/components/storefront/product/product-detail-view";
import {
  SEED_BRANDS,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
} from "@/mocks/seed-data";

const DEFAULT_META = {
  title: "مشخصات و خرید قطعه جلوبندی | یدک‌جلوبندی",
  description:
    "مشاهده مشخصات فنی، جدول سازگاری خودرو و خرید آنلاین قطعات تخصصی جلوبندی در فروشگاه یدک‌جلوبندی.",
};

async function fetchProductMetadataFromApi(slug) {
  const apiUrl = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(apiUrl)) return null;

  try {
    const res = await fetch(`${apiUrl}/products/${encodeURIComponent(slug)}`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.product || null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const useMock = process.env.NEXT_PUBLIC_USE_MOCK !== "false";

  if (!useMock) {
    const remoteProduct = await fetchProductMetadataFromApi(slug);
    if (remoteProduct) {
      return {
        title: `${remoteProduct.title} | یدک‌جلوبندی`,
        description: `خرید آنلاین ${remoteProduct.title}${
          remoteProduct.brand?.name ? ` برند ${remoteProduct.brand.name}` : ""
        }${
          remoteProduct.category?.name
            ? ` از دسته ${remoteProduct.category.name}`
            : ""
        }${
          remoteProduct.warranty ? ` با ${remoteProduct.warranty}` : ""
        } و بررسی تطابق دقیق خودرو در یدک‌جلوبندی.`,
      };
    }
    return DEFAULT_META;
  }

  const product = SEED_PRODUCTS.find((p) => p.slug === slug || p.id === slug);
  if (!product) {
    return DEFAULT_META;
  }

  const brand = SEED_BRANDS.find((b) => b.id === product.brandId);
  const category = SEED_CATEGORIES.find((c) => c.id === product.categoryId);

  return {
    title: `${product.title} | یدک‌جلوبندی`,
    description: `خرید آنلاین ${product.title}${
      brand ? ` برند ${brand.name}` : ""
    }${
      category ? ` از دسته ${category.name}` : ""
    } با ${product.warranty} و بررسی تطابق دقیق خودرو در یدک‌جلوبندی.`,
  };
}

export default async function ProductDetailPage({ params }) {
  const { slug } = await params;
  return <ProductDetailView slug={slug} />;
}
