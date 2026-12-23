import { headers } from "next/headers";
import { isAdminHostname } from "@/lib/admin-routes";
import { getSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function robots() {
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") || hdrs.get("host") || "";

  if (isAdminHostname(host)) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  const siteUrl = getSiteUrl();

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/admin-login",
        "/profile",
        "/checkout",
        "/payment",
        "/order-success",
        "/login",
        "/register",
        "/verify-otp",
        "/forgot-password",
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
