import { OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "Review request templates for text, email and in person";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage({
    eyebrow: "Free templates",
    title: "Review request templates for text, email and in person",
    text: "Copy-ready messages that get customers to leave a Google review.",
  });
}
