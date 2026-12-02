import { OG_SIZE, ogImage } from "@/lib/seo/og-image";

export const alt = "Free Google review link and QR code generator";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage({
    eyebrow: "Free tool",
    title: "Google review link & QR code generator",
    text: "Send customers straight to your review form. Free, no sign-up.",
  });
}
