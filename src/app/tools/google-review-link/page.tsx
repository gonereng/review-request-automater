import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/app/dashboard/_components/icon";
import { Faq } from "@/app/_landing/faq";
import { LandingFooter } from "@/app/_landing/footer";
import { Reveal } from "@/app/_landing/motion";
import { Nav } from "@/app/_landing/nav";
import "@/app/_landing/landing.css";
import { getCurrentUser } from "@/lib/auth/session";
import { TRIAL } from "@/lib/billing/plans";
import { JsonLd, SITE_NAME, breadcrumbJsonLd, faqJsonLd, siteUrl } from "@/lib/seo/site";
import { placesSearchEnabled } from "@/lib/tools/places";
import { PLACE_ID_FINDER } from "@/lib/tools/review-link";
import { ReviewLinkGenerator } from "./generator";

export const dynamic = "force-dynamic"; // search availability and sign-in state are read per request

const PATH = "/tools/google-review-link";
const TITLE = "Free Google Review Link & QR Code Generator";
const DESCRIPTION =
  "Create your Google review link and a printable QR code in seconds. Free, no sign-up. Customers land straight on the review form for your business.";

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | ${SITE_NAME}` },
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: { url: PATH, title: TITLE, description: DESCRIPTION },
};

const faqs = [
  {
    q: "Is this Google review link generator really free?",
    a: "Yes. Creating the link and downloading the QR code is free, with no sign-up and no limits on how often you use the link or the code. They point straight to Google, not to us, so they keep working forever.",
  },
  {
    q: "What does the link do?",
    a: "It opens your business on Google with the review form already open, so customers only have to pick the stars and write a few words. On phones it opens in the browser or the Google Maps app.",
  },
  {
    q: "What's the difference between a g.page link and a placeid link?",
    a: "Both open the same review form. The g.page/r/… link comes from the “Ask for reviews” button in your Google Business Profile. The search.google.com/local/writereview?placeid=… link is built from your Place ID, which anyone can look up. Use whichever you have.",
  },
  {
    q: "Why doesn't my Google Maps link work?",
    a: "Links copied from Google Maps (maps.app.goo.gl/…) or the share button open your profile, not the review form, and they don't contain your Place ID. Search for your business above, use Google's Place ID Finder, or copy the link from “Ask for reviews” in your Business Profile.",
  },
  {
    q: "Does the link or QR code ever expire?",
    a: "No, as long as your business stays on Google. If you move and Google creates a new listing, your Place ID can change; open the link once in a while to check that it still shows your business.",
  },
  {
    q: "How big should I print the QR code?",
    a: "At least 2 × 2 cm (about 0.8 inches) on receipts and cards, and larger for signs that people scan from a distance: roughly 1 cm of code per 10 cm of scanning distance. Download the SVG for print; it stays sharp at any size.",
  },
  {
    q: "Am I allowed to ask customers for Google reviews?",
    a: "Yes, Google encourages it. What's not allowed is offering anything in return (discounts, gifts, entries in a draw), asking only happy customers (“review gating”), or writing reviews for yourself. Ask every customer, the same way.",
  },
];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24">
      <Reveal>
        <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">{title}</h2>
        <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-neutral-400">{children}</div>
      </Reveal>
    </section>
  );
}

const uses: { icon: IconName; title: string; text: string }[] = [
  { icon: "message", title: "Text after the job", text: "The highest response rate: a short, personal text a few hours after the visit." },
  { icon: "mail", title: "Email and invoices", text: "Add the link to receipts, invoices and your email signature." },
  { icon: "qr", title: "Counter and table signs", text: "A QR code at checkout, on tables or in the waiting room." },
  { icon: "card", title: "Business cards and flyers", text: "Print the QR code on the back of your card or a leave-behind." },
];

async function isSignedIn() {
  try {
    return !!(await getCurrentUser());
  } catch {
    return false;
  }
}

export default async function GoogleReviewLinkTool() {
  const signedIn = await isSignedIn();
  const appJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: TITLE,
    url: `${siteUrl()}${PATH}`,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    description: DESCRIPTION,
    offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
    publisher: { "@type": "Organization", name: SITE_NAME, url: siteUrl() },
  };

  return (
    <div className="lp-root min-h-screen overflow-x-clip bg-[#0a0908] text-neutral-200 [color-scheme:dark] selection:bg-primary/40">
      <noscript>
        <style>{`.lp-reveal{opacity:1!important;transform:none!important;filter:none!important}`}</style>
      </noscript>
      <JsonLd data={appJsonLd} />
      <JsonLd data={faqJsonLd(faqs)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Google review link generator", path: PATH },
        ])}
      />
      <Nav signedIn={signedIn} />

      <main>
        <section className="relative pt-32 pb-16 sm:pt-40">
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            <div className="absolute top-0 left-1/2 h-72 w-[80%] -translate-x-1/2 rounded-full bg-primary/15 blur-[110px]" />
          </div>
          <div className="relative mx-auto max-w-3xl px-4 sm:px-6">
            <nav aria-label="Breadcrumb" className="lp-rise mb-6 text-center text-sm text-neutral-500">
              <Link href="/" className="hover:text-white">
                Home
              </Link>{" "}
              / <span className="text-neutral-300">Free tools</span>
            </nav>
            <h1 className="lp-rise text-center text-[34px] leading-[1.1] font-semibold tracking-tight text-white sm:text-5xl">
              Free Google review link &amp; QR code generator
            </h1>
            <p className="lp-rise mx-auto mt-5 max-w-2xl text-center text-base text-neutral-400 sm:text-lg">
              Get the link that opens your Google review form directly, plus a QR code for your counter, receipts and cards. Free, no sign-up.
            </p>
            <div className="lp-rise mt-10">
              <ReviewLinkGenerator searchEnabled={placesSearchEnabled()} signedIn={signedIn} />
            </div>
            <p className="mt-4 text-center text-xs text-neutral-500">
              The link and QR code point straight to Google. We don&apos;t store your business or track scans.
            </p>
          </div>
        </section>

        <div className="mx-auto max-w-3xl space-y-20 px-4 pb-24 sm:px-6">
          <Section id="find-your-link" title="How to find your Google review link">
            <p>There are three ways to get it. All three lead to the same review form.</p>
            <ol className="space-y-4">
              {[
                [
                  "Use the generator above",
                  <>Search for your business name and city, pick your business, and copy the link or download the QR code.</>,
                ],
                [
                  "From your Google Business Profile",
                  <>
                    Sign in to the Google account that manages your business and search for your business name on Google. In the profile panel,
                    choose <b className="text-neutral-200">Ask for reviews</b> (or <b className="text-neutral-200">Read reviews → Get more reviews</b>)
                    and copy the <span className="font-mono text-sm">g.page/r/…</span> link.
                  </>,
                ],
                [
                  "With your Place ID",
                  <>
                    Look up your business in{" "}
                    <a href={PLACE_ID_FINDER} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">
                      Google&apos;s Place ID Finder
                    </a>
                    , copy the ID (it usually starts with <span className="font-mono text-sm">ChIJ</span>) and paste it into the generator. Your link is{" "}
                    <span className="font-mono text-sm break-all">https://search.google.com/local/writereview?placeid=YOUR_PLACE_ID</span>.
                  </>,
                ],
              ].map(([title, text], i) => (
                <li key={i} className="flex gap-4 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/15 text-sm font-semibold text-primary">{i + 1}</span>
                  <div>
                    <div className="font-medium text-white">{title}</div>
                    <p className="mt-1 text-sm text-neutral-400">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Section>

          <Section id="where-to-use" title="Where to use your review link and QR code">
            <p>
              Most happy customers never think of leaving a review. The ones who do need it to be easy: one tap, right after a good experience. Put
              the link where your customers already are:
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {uses.map((u) => (
                <div key={u.title} className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                  <Icon name={u.icon} className="size-5 text-primary" />
                  <div className="mt-2 font-medium text-white">{u.title}</div>
                  <p className="mt-1 text-sm text-neutral-400">{u.text}</p>
                </div>
              ))}
            </div>
          </Section>

          <Section id="how-to-ask" title="How to ask for a Google review">
            <p>Timing and wording matter more than anything else:</p>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <b className="text-neutral-200">Ask soon.</b> Within a day of the visit, while the experience is fresh. A week later, most people won&apos;t
                bother.
              </li>
              <li>
                <b className="text-neutral-200">Keep it short and personal.</b> Use their first name, your business name and the link. Nothing else.
              </li>
              <li>
                <b className="text-neutral-200">Ask everyone, once.</b> Don&apos;t chase people who didn&apos;t respond, and never ask only the customers you
                think are happy.
              </li>
            </ul>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm">
              <div className="mb-1 text-xs font-medium tracking-wider text-neutral-500 uppercase">Example text message</div>
              <p className="text-neutral-200">
                Hi Sarah, thanks for choosing Joe&apos;s Plumbing today! Would you take 30 seconds to leave us a Google review?
                https://g.page/r/…/review
              </p>
            </div>
          </Section>

          <Section id="google-rules" title="Google's rules for review requests">
            <p>Asking for reviews is allowed and encouraged. These things break Google&apos;s policies and can get reviews removed:</p>
            <ul className="list-disc space-y-2 pl-5">
              <li>Offering discounts, gifts or anything else in exchange for a review.</li>
              <li>“Review gating”: asking only satisfied customers, or screening people before sending them to Google.</li>
              <li>Writing reviews for your own business, or asking employees and family to.</li>
              <li>Reviews from a single place or device, e.g. a tablet at your counter that customers use to post.</li>
            </ul>
          </Section>

          <section id="faq" className="scroll-mt-24">
            <Reveal>
              <h2 className="mb-6 text-2xl font-semibold tracking-tight text-white sm:text-3xl">Frequently asked questions</h2>
              <Faq items={faqs} />
            </Reveal>
          </section>

          <Reveal>
            <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/15 via-white/[0.03] to-transparent p-8 text-center sm:p-10">
              <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">Get reviews without remembering to ask</h2>
              <p className="mx-auto mt-3 max-w-xl text-neutral-400">
                Review Requests sends your review link to every customer by text or email after the job, at the right time, once, and respects
                opt-outs. You just see the clicks come in.
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Link
                  href={signedIn ? "/dashboard" : "/signup"}
                  className="lp-glow inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-medium text-white transition hover:bg-primary-hover"
                >
                  {signedIn ? "Go to dashboard" : `Start your ${TRIAL.days}-day free trial`} <Icon name="arrowRight" />
                </Link>
                <Link
                  href="/#how-it-works"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3 text-sm font-medium text-white transition hover:border-white/30"
                >
                  See how it works
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </main>

      <LandingFooter signedIn={signedIn} />
    </div>
  );
}
