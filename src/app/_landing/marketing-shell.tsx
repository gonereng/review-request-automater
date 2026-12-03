import type { ReactNode } from "react";
import { getCurrentUser } from "@/lib/auth/session";
import { JsonLd } from "@/lib/seo/site";
import { LandingFooter } from "./footer";
import { Nav } from "./nav";
import "./landing.css";

/** Signed in? If Appwrite is unreachable, public pages render as logged out instead of failing. */
export async function isSignedIn(): Promise<boolean> {
  try {
    return !!(await getCurrentUser());
  } catch {
    return false;
  }
}

/** Dark landing-page frame (nav, footer, structured data) for public marketing pages: tools, guides, templates. */
export function MarketingShell({ signedIn, jsonLd = [], children }: { signedIn: boolean; jsonLd?: unknown[]; children: ReactNode }) {
  return (
    <div className="lp-root min-h-screen overflow-x-clip bg-[#0a0908] text-neutral-200 [color-scheme:dark] selection:bg-primary/40">
      <noscript>
        <style>{`.lp-reveal{opacity:1!important;transform:none!important;filter:none!important}`}</style>
      </noscript>
      {jsonLd.map((data, i) => (
        <JsonLd key={i} data={data} />
      ))}
      <Nav signedIn={signedIn} />
      <main>{children}</main>
      <LandingFooter signedIn={signedIn} />
    </div>
  );
}
