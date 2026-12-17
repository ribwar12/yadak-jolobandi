import { ProductDetailView } from "@/components/storefront/product/product-detail-view";
import {
  fetchServerProduct,
  getSiteUrl,
  safeJsonLd,
  toAbsoluteUrl,
} from "@/lib/seo";

const DEFAULT_META = {
  title: "مشخصات و خرید قطعه جلوبندی | یدک‌جلوبندی",
  description:
    "مشاهده مشخصات فنی، جدول سازگاری خودرو و خرید آنلاین قطعات تخصصی جلوبندی در فروشگاه یدک‌جلوبندی.",
};

function buildProductDescription(product) {
  return `خرید آنلاین ${product.title}${
    product.brand?.name ? ` برند ${product.brand.name}` : ""
  }${
    product.category?.name ? ` از دسته ${product.category.name}` : ""
  }${
    product.warranty ? ` با ${product.warranty}` : ""
  } و بررسی تطابق دقیق خودرو در یدک‌جلوبندی.`;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await fetchServerProduct(slug);
  if (!product) return DEFAULT_META;

  const title = `${product.title} | یدک‌جلوبندی`;
  const description = buildProductDescription(product);
  const canonicalPath = `/products/${encodeURIComponent(product.slug || slug)}`;
  const primaryImage = product.images?.[0] || "/images/products/suspension-pack.svg";

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "website",
      locale: "fa_IR",
      url: canonicalPath,
      title,
      description,
      images: [{ url: primaryImage, alt: product.title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [primaryImage],
    },
  };
}

export default async function ProductDetailPage({ params }) {
  const { slug } = await params;
  const product = await fetchServerProduct(slug);

  let productJsonLd = null;
  if (product) {
    const siteUrl = getSiteUrl();
    const productUrl = `${siteUrl}/products/${encodeURIComponent(product.slug || slug)}`;
    const unitPriceToman =
      product.effectivePrice ||
      (product.discountPrice && product.discountPrice < product.price
        ? product.discountPrice
        : product.price);

    productJsonLd = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.title,
      sku: product.sku,
      description: buildProductDescription(product),
      image: (product.images && product.images.length > 0
        ? product.images
        : ["/images/products/suspension-pack.svg"]
      ).map((img) => toAbsoluteUrl(img, siteUrl)),
      ...(product.brand?.name
        ? {
            brand: {
              "@type": "Brand",
              name: product.brand.name,
            },
          }
        : {}),
      ...(product.category?.name ? { category: product.category.name } : {}),
      offers: {
        "@type": "Offer",
        url: productUrl,
        priceCurrency: "IRR",
        price: Number(unitPriceToman || 0) * 10,
        availability:
          Number(product.stock) > 0
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock",
        itemCondition: "https://schema.org/NewCondition",
      },
    };
  }

  return (
    <>
      {productJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(productJsonLd) }}
        />
      )}
      <ProductDetailView slug={slug} />
    </>
  );
}
