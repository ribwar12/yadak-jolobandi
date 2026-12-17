import { headers } from "next/headers";
import { isAdminHostname } from "@/lib/admin-routes";
import { fetchServerSitemapEntities, getSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap() {
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") || hdrs.get("host") || "";

  if (isAdminHostname(host)) {
    return [];
  }

  const siteUrl = getSiteUrl();
  const now = new Date();
  const { products, posts } = await fetchServerSitemapEntities();

  const staticRoutes = [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${siteUrl}/products`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/blog`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${siteUrl}/track-order`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
  ];

  const productRoutes = (products || [])
    .filter((p) => p?.slug && p.isActive !== false)
    .map((p) => ({
      url: `${siteUrl}/products/${encodeURIComponent(p.slug)}`,
      lastModified: p.updatedAt || p.createdAt ? new Date(p.updatedAt || p.createdAt) : now,
      changeFrequency: "daily",
      priority: 0.85,
    }));

  const postRoutes = (posts || [])
    .filter((post) => post?.slug)
    .map((post) => ({
      url: `${siteUrl}/blog/${encodeURIComponent(post.slug)}`,
      lastModified:
        post.updatedAt || post.publishedAt || post.createdAt
          ? new Date(post.updatedAt || post.publishedAt || post.createdAt)
          : now,
      changeFrequency: "weekly",
      priority: 0.75,
    }));

  return [...staticRoutes, ...productRoutes, ...postRoutes];
}
