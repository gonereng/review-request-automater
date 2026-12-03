import { PLANS, PLAN_IDS, TRIAL } from "@/lib/billing/plans";
import { COMPETITORS } from "@/lib/marketing/competitors";
import { INDUSTRIES } from "@/lib/marketing/industries";

export const SITE_NAME = "Review Requests";

/** Public origin used for canonical URLs, the sitemap and social previews (PUBLIC_APP_URL). */
export function siteUrl(): string {
  return (process.env.PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
}

/** Public, indexable pages, in sitemap order. */
export const PUBLIC_PAGES: { path: string; priority: number; changeFrequency: "weekly" | "monthly" | "yearly" }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/tools/google-review-link", priority: 0.9, changeFrequency: "monthly" },
  { path: "/guides/get-more-google-reviews", priority: 0.8, changeFrequency: "monthly" },
  { path: "/templates/review-request", priority: 0.8, changeFrequency: "monthly" },
  { path: "/for", priority: 0.6, changeFrequency: "monthly" },
  ...INDUSTRIES.map((i) => ({ path: `/for/${i.slug}`, priority: 0.7, changeFrequency: "monthly" as const })),
  { path: "/alternatives", priority: 0.6, changeFrequency: "monthly" },
  ...COMPETITORS.map((c) => ({ path: `/alternatives/${c.slug}`, priority: 0.7, changeFrequency: "monthly" as const })),
  { path: "/docs", priority: 0.6, changeFrequency: "monthly" },
  { path: "/docs/integrations/n8n", priority: 0.5, changeFrequency: "monthly" },
  { path: "/signup", priority: 0.5, changeFrequency: "yearly" },
  { path: "/privacy", priority: 0.2, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.2, changeFrequency: "yearly" },
  { path: "/imprint", priority: 0.1, changeFrequency: "yearly" },
];

/** Structured data for the product (schema.org SoftwareApplication). */
export function softwareJsonLd() {
  const url = siteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE_NAME,
    url,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    description: `Sends every customer an automatic Google review request by SMS or email after the job, with click tracking. ${TRIAL.days}-day free trial.`,
    offers: PLAN_IDS.map((id) => ({
      "@type": "Offer",
      name: PLANS[id].name,
      price: PLANS[id].priceMonthly,
      priceCurrency: "USD",
      url: `${url}/#pricing`,
    })),
  };
}

export function faqJsonLd(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((i, n) => ({ "@type": "ListItem", position: n + 1, name: i.name, item: `${siteUrl()}${i.path}` })),
  };
}

/** Renders JSON-LD safely inside a <script> tag (no "</script>" breakouts). */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
