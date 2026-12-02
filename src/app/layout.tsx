import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import { ThemeWatcher } from "./_theme/theme-controls";
import { themeScript } from "./_theme/theme";
import { SITE_NAME, siteUrl } from "@/lib/seo/site";
import "./globals.css";

const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-poppins", display: "swap" });

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(siteUrl()),
    title: SITE_NAME,
    description: "Automatically ask every customer for a Google review after the job, by SMS or email.",
    applicationName: SITE_NAME,
    openGraph: { type: "website", siteName: SITE_NAME, locale: "en_US" },
    twitter: { card: "summary_large_image" },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: the theme script sets the .dark class before React hydrates.
    <html lang="en" className={poppins.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans antialiased">
        {children}
        <ThemeWatcher />
      </body>
    </html>
  );
}
