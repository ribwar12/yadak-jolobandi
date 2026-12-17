import { HeroSection } from "@/components/storefront/home/hero-section";
import { CarFinderSection } from "@/components/storefront/home/car-finder-section";
import { CarFamiliesSection } from "@/components/storefront/home/car-families-section";
import { BundlesSection } from "@/components/storefront/home/bundles-section";
import { CategoriesSection } from "@/components/storefront/home/categories-section";
import { TrustSection } from "@/components/storefront/home/trust-section";
import { GuideCtaSection } from "@/components/storefront/home/guide-cta-section";
import { getSiteUrl, safeJsonLd, toAbsoluteUrl } from "@/lib/seo";
import { SEED_SETTINGS } from "@/mocks/seed-data";

const homeTitle = "مرجع تخصصی قطعات جلوبندی و سیستم تعلیق خودرو | یدک‌جلوبندی";
const homeDescription =
  "خرید آنلاین پک کامل جلوبندی، طبق، بوش، سیبک، میل موج‌گیر و کمک‌فنر خودروهای ایران‌خودرو، سایپا و مونتاژی با ضمانت اصالت و تطابق فنی.";

export const metadata = {
  title: homeTitle,
  description: homeDescription,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: "/",
    title: homeTitle,
    description: homeDescription,
  },
};

export default function StorefrontHomePage() {
  const siteUrl = getSiteUrl();
  const storeJsonLd = {
    "@context": "https://schema.org",
    "@type": "AutoPartsStore",
    name: SEED_SETTINGS.storeName || "یدک‌جلوبندی",
    description: homeDescription,
    url: siteUrl,
    image: toAbsoluteUrl("/images/banners/hero-workshop.jpg", siteUrl),
    telephone: SEED_SETTINGS.supportPhoneRaw || "02133990011",
    address: {
      "@type": "PostalAddress",
      streetAddress: SEED_SETTINGS.address,
      addressLocality: "تهران",
      addressCountry: "IR",
    },
    openingHours: SEED_SETTINGS.workingHours,
  };

  return (
    <div className="flex flex-col min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(storeJsonLd) }}
      />
      <HeroSection />
      <CarFinderSection />
      <CarFamiliesSection />
      <BundlesSection />
      <CategoriesSection />
      <TrustSection />
      <GuideCtaSection />
    </div>
  );
}
