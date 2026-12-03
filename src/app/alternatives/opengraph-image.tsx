import { OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "Alternatives to Podium, Birdeye and NiceJob";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage({ eyebrow: "Compare", title: "Alternatives to Podium, Birdeye and NiceJob", text: "Automatic Google review requests from $19/month." });
}
