import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Review Request Automator",
  description: "Automatically ask customers for a Google review after every service.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
