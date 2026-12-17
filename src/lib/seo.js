import {
  SEED_BRANDS,
  SEED_CATEGORIES,
  SEED_POSTS,
  SEED_PRODUCTS,
} from "@/mocks/seed-data";

const DEFAULT_SITE_URL = "https://yadakjolobandi.ir";

function normalizeBaseUrl(raw) {
  const trimmed = String(raw || "").trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function getSiteUrl() {
  const candidate =
    normalizeBaseUrl(process.env.NEXT_PUBLIC_STOREFRONT_URL) ||
    normalizeBaseUrl(process.env.NEXT_PUBLIC_SITE_URL) ||
    normalizeBaseUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
    normalizeBaseUrl(process.env.VERCEL_URL) ||
    DEFAULT_SITE_URL;

  try {
    new URL(candidate);
    return candidate;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export function toAbsoluteUrl(pathOrUrl, baseUrl = getSiteUrl()) {
  if (!pathOrUrl) return baseUrl;
  const str = String(pathOrUrl).trim();
  if (/^https?:\/\//i.test(str)) return str;
  const normalizedPath = str.startsWith("/") ? str : `/${str}`;
  return `${baseUrl.replace(/\/+$/, "")}${normalizedPath}`;
}

export function safeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function getAbsoluteApiUrl() {
  const apiUrl = (process.env.NEXT_PUBLIC_API_URL || "").trim().replace(/\/+$/, "");
  return /^https?:\/\//i.test(apiUrl) ? apiUrl : "";
}

function enrichSeedProduct(product) {
  if (!product) return null;
  const brand = SEED_BRANDS.find((b) => b.id === product.brandId) || null;
  const category = SEED_CATEGORIES.find((c) => c.id === product.categoryId) || null;
  const effectivePrice =
    product.discountPrice && product.discountPrice < product.price
      ? product.discountPrice
      : product.price;

  return {
    ...product,
    brand,
    category,
    effectivePrice,
  };
}

export async function fetchServerProduct(slug) {
  const useMock = process.env.NEXT_PUBLIC_USE_MOCK !== "false";
  const apiUrl = getAbsoluteApiUrl();

  if (!useMock && apiUrl) {
    try {
      const res = await fetch(`${apiUrl}/products/${encodeURIComponent(slug)}`, {
        next: { revalidate: 60 },
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.product) return data.product;
      }
    } catch {
      return null;
    }
    return null;
  }

  const found = SEED_PRODUCTS.find((p) => p.slug === slug || p.id === slug);
  return enrichSeedProduct(found);
}

export async function fetchServerBlogPost(slug) {
  const useMock = process.env.NEXT_PUBLIC_USE_MOCK !== "false";
  const apiUrl = getAbsoluteApiUrl();

  if (!useMock && apiUrl) {
    try {
      const res = await fetch(`${apiUrl}/blog/${encodeURIComponent(slug)}`, {
        next: { revalidate: 60 },
      });
      if (res.ok) {
        const data = await res.json();
        return data?.post || data || null;
      }
    } catch {
      return null;
    }
    return null;
  }

  return (
    SEED_POSTS.find(
      (p) => (p.slug === slug || p.id === slug) && p.status === "published"
    ) || null
  );
}

export async function fetchServerSitemapEntities() {
  const useMock = process.env.NEXT_PUBLIC_USE_MOCK !== "false";
  const apiUrl = getAbsoluteApiUrl();

  if (!useMock && apiUrl) {
    try {
      const [productsRes, blogRes] = await Promise.all([
        fetch(`${apiUrl}/products?page=1&pageSize=200`, {
          next: { revalidate: 300 },
        }),
        fetch(`${apiUrl}/blog?page=1&pageSize=100`, {
          next: { revalidate: 300 },
        }),
      ]);

      const productsData = productsRes.ok ? await productsRes.json() : null;
      const blogData = blogRes.ok ? await blogRes.json() : null;

      return {
        products: Array.isArray(productsData?.items) ? productsData.items : [],
        posts: Array.isArray(blogData?.items) ? blogData.items : [],
      };
    } catch {
      return { products: [], posts: [] };
    }
  }

  return {
    products: SEED_PRODUCTS.filter((p) => p.isActive !== false),
    posts: SEED_POSTS.filter((p) => p.status === "published"),
  };
}
