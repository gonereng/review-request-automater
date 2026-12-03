import { OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "How to get more Google reviews";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage({
    eyebrow: "Guide",
    title: "How to get more Google reviews",
    text: "10 steps for local businesses: when to ask, what to say, and Google's rules.",
  });
}
