import type { Metadata } from "next";
import Link from "next/link";
import { ArticleHeader, CtaBox, RelatedResources } from "@/app/_landing/article";
import { isSignedIn, MarketingShell } from "@/app/_landing/marketing-shell";
import { Icon } from "@/app/dashboard/_components/icon";
import { PLANS, TRIAL } from "@/lib/billing/plans";
import { COMPETITORS } from "@/lib/marketing/competitors";
import { SITE_NAME, breadcrumbJsonLd } from "@/lib/seo/site";

export const dynamic = "force-dynamic"; // sign-in state is read per request

const TITLE = "Podium, Birdeye & NiceJob Alternatives for Google Reviews";
const DESCRIPTION = `How Review Requests compares with Podium, Birdeye and NiceJob: prices, trials, contracts and what each tool does. From $${PLANS.starter.priceMonthly}/month.`;

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | ${SITE_NAME}` },
  description: DESCRIPTION,
  alternates: { canonical: "/alternatives" },
  openGraph: { url: "/alternatives", title: TITLE, description: DESCRIPTION },
};

export default async function Alternatives() {
  const signedIn = await isSignedIn();
  return (
    <MarketingShell
      signedIn={signedIn}
      jsonLd={[
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Alternatives", path: "/alternatives" },
        ]),
      ]}
    >
      <ArticleHeader
        crumb="Alternatives"
        eyebrow="Compare"
        title="Alternatives to Podium, Birdeye and NiceJob"
        lead={
          <>
            All-in-one platforms do a lot, and cost accordingly. If what you need is a steady stream of Google reviews, here&apos;s how Review Requests
            compares, with facts taken from each company&apos;s own pricing page.
          </>
        }
      />
      <div className="mx-auto max-w-3xl space-y-14 px-4 pb-24 sm:px-6">
        <div className="space-y-4">
          {COMPETITORS.map((c) => (
            <Link
              key={c.slug}
              href={`/alternatives/${c.slug}`}
              className="group block rounded-xl border border-white/10 bg-white/[0.02] p-5 transition hover:border-primary/40"
            >
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-lg font-semibold text-white">Review Requests vs {c.name}</h2>
                <Icon name="arrowRight" className="size-4 shrink-0 text-neutral-500 transition group-hover:translate-x-0.5 group-hover:text-primary" />
              </div>
              <p className="mt-2 text-sm text-neutral-400">{c.summary}</p>
              <p className="mt-3 text-sm text-neutral-300">
                <span className="text-neutral-500">{c.name}:</span> {c.fromPrice !== null ? `from $${c.fromPrice}/month` : "prices on request"} ·{" "}
                <span className="text-neutral-500">Review Requests:</span> from ${PLANS.starter.priceMonthly}/month
              </p>
              <p className="mt-1 text-xs text-neutral-500">Checked on {c.checkedOn}.</p>
            </Link>
          ))}
        </div>
        <CtaBox
          signedIn={signedIn}
          trialDays={TRIAL.days}
          title="Try it free, no sales call"
          text={`${TRIAL.days} days, ${TRIAL.requests} review requests, no credit card.`}
        />
        <RelatedResources exclude="" />
        <p className="border-t border-white/10 pt-6 text-xs leading-relaxed text-neutral-500">
          Podium, Birdeye and NiceJob are trademarks of their respective owners. Review Requests is not affiliated with, endorsed by or sponsored by any of
          them.
        </p>
      </div>
    </MarketingShell>
  );
}
