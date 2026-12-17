import { BlogDetailView } from "@/components/storefront/blog/blog-detail-view";
import {
  fetchServerBlogPost,
  getSiteUrl,
  safeJsonLd,
  toAbsoluteUrl,
} from "@/lib/seo";

const DEFAULT_META = {
  title: "مقالات و راهنمای فنی جلوبندی | یدک‌جلوبندی",
  description:
    "آموزش عیب‌یابی، نگهداری و انتخاب قطعات تخصصی جلوبندی و سیستم تعلیق خودرو.",
};

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = await fetchServerBlogPost(slug);
  if (!post) return DEFAULT_META;

  const title = `${post.metaTitle || post.title} | یدک‌جلوبندی`;
  const description = post.metaDescription || post.excerpt || DEFAULT_META.description;
  const canonicalPath = `/blog/${encodeURIComponent(post.slug || slug)}`;
  const coverImage = post.coverImage || "/images/banners/hero-workshop.jpg";

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "article",
      locale: "fa_IR",
      url: canonicalPath,
      title,
      description,
      publishedTime: post.publishedAt || post.createdAt,
      images: [{ url: coverImage, alt: post.title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [coverImage],
    },
  };
}

export default async function BlogPostDetailPage({ params }) {
  const { slug } = await params;
  const post = await fetchServerBlogPost(slug);

  let articleJsonLd = null;
  if (post) {
    const siteUrl = getSiteUrl();
    const postUrl = `${siteUrl}/blog/${encodeURIComponent(post.slug || slug)}`;

    articleJsonLd = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: post.title,
      description: post.metaDescription || post.excerpt,
      image: [toAbsoluteUrl(post.coverImage || "/images/banners/hero-workshop.jpg", siteUrl)],
      datePublished: post.publishedAt || post.createdAt,
      dateModified: post.updatedAt || post.publishedAt || post.createdAt,
      author: {
        "@type": "Person",
        name: post.authorName || "تیم فنی یدک‌جلوبندی",
      },
      publisher: {
        "@type": "Organization",
        name: "یدک‌جلوبندی",
        url: siteUrl,
      },
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": postUrl,
      },
    };
  }

  return (
    <>
      {articleJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(articleJsonLd) }}
        />
      )}
      <BlogDetailView slug={slug} />
    </>
  );
}
