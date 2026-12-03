import { competitorBySlug } from "@/lib/marketing/competitors";
import { OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "Review Requests compared";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const c = competitorBySlug((await params).slug);
  return ogImage({
    eyebrow: "Compare",
    title: c ? `Looking for a ${c.name} alternative?` : "Review Requests compared",
    text: "Automatic Google review requests by SMS and email. Published prices, no contract.",
  });
}
