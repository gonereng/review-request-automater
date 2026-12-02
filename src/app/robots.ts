import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo/site";

export const dynamic = "force-dynamic"; // PUBLIC_APP_URL is read at runtime

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard", "/onboarding", "/api/", "/auth/", "/r/", "/u/", "/account-deleted"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
