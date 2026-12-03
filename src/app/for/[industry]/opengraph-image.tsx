import { industryBySlug } from "@/lib/marketing/industries";
import { OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "Google review requests for local businesses";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ industry: string }> }) {
  const ind = industryBySlug((await params).industry);
  return ogImage({
    eyebrow: ind ? `For ${ind.name}` : "Review Requests",
    title: ind?.headline ?? "More Google reviews, automatically",
    text: "A text or email after every job with a one-tap link to your Google review page.",
  });
}
