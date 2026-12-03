import type { Metadata } from "next";
import Link from "next/link";
import { ArticleHeader, CtaBox, RelatedResources } from "@/app/_landing/article";
import { isSignedIn, MarketingShell } from "@/app/_landing/marketing-shell";
import { Icon } from "@/app/dashboard/_components/icon";
import { TRIAL } from "@/lib/billing/plans";
import { INDUSTRIES } from "@/lib/marketing/industries";
import { SITE_NAME, breadcrumbJsonLd } from "@/lib/seo/site";

export const dynamic = "force-dynamic"; // sign-in state is read per request

const TITLE = "Google Review Requests for Local Businesses";
const DESCRIPTION = "Automatic Google review requests for HVAC companies, plumbers, dentists, auto repair shops, salons, cleaning services and landscapers.";

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | ${SITE_NAME}` },
  description: DESCRIPTION,
  alternates: { canonical: "/for" },
  openGraph: { url: "/for", title: TITLE, description: DESCRIPTION },
};

export default async function Industries() {
  const signedIn = await isSignedIn();
  return (
    <MarketingShell
      signedIn={signedIn}
      jsonLd={[
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Industries", path: "/for" },
        ]),
      ]}
    >
      <ArticleHeader
        crumb="Industries"
        eyebrow="Industries"
        title="Review requests for your kind of business"
        lead="Every business finishes jobs differently. Pick yours for the right timing, wording and tips, plus templates you can use right away."
      />
      <div className="mx-auto max-w-3xl space-y-14 px-4 pb-24 sm:px-6">
        <div className="grid gap-3 sm:grid-cols-2">
          {INDUSTRIES.map((i) => (
            <Link key={i.slug} href={`/for/${i.slug}`} className="group rounded-xl border border-white/10 bg-white/[0.02] p-5 transition hover:border-primary/40">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-semibold text-white">{i.label}</h2>
                <Icon name="arrowRight" className="size-4 text-neutral-500 transition group-hover:translate-x-0.5 group-hover:text-primary" />
              </div>
              <p className="mt-1 text-sm text-neutral-400">{i.headline}.</p>
            </Link>
          ))}
        </div>
        <p className="text-sm text-neutral-400">
          Not listed? Review Requests works for any business that knows when a job or visit is done and has the customer&apos;s phone number or email:
          clinics, spas, vets, contractors, restaurants with reservations and more.
        </p>
        <CtaBox
          signedIn={signedIn}
          trialDays={TRIAL.days}
          title="Start collecting reviews this week"
          text={`${TRIAL.days}-day free trial with ${TRIAL.requests} review requests, no credit card.`}
        />
        <RelatedResources exclude="" />
      </div>
    </MarketingShell>
  );
}
