import { OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "Review Requests: get more Google reviews automatically";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage({
    eyebrow: "Automatic review requests",
    title: "Turn every happy customer into a Google review",
    text: "A text or email after every job with a one-tap link to your Google review page.",
  });
}
