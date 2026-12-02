import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import { ThemeWatcher } from "./_theme/theme-controls";
import { themeScript } from "./_theme/theme";
import "./globals.css";

const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-poppins", display: "swap" });

export const metadata: Metadata = {
  title: "Review Request Automator",
  description: "Automatically ask customers for a Google review after every service.",
};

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
