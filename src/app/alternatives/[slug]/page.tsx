import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ArticleHeader, ArticleSection, Bullets, CtaBox, RelatedResources, TextLink } from "@/app/_landing/article";
import { Faq } from "@/app/_landing/faq";
import { isSignedIn, MarketingShell } from "@/app/_landing/marketing-shell";
import { Icon } from "@/app/dashboard/_components/icon";
import { PLANS, TRIAL } from "@/lib/billing/plans";
import { COMPETITORS, competitorBySlug, type Competitor } from "@/lib/marketing/competitors";
import { SITE_NAME, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo/site";

export const dynamic = "force-dynamic"; // sign-in state is read per request

type Props = { params: Promise<{ slug: string }> };

const OUR_PRICE = PLANS.starter.priceMonthly;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = competitorBySlug((await params).slug);
  if (!c) return {};
  const title = `${c.name} Alternative for Google Review Requests`;
  const description = `Comparing ${c.name} and Review Requests: pricing, free trial, contracts and features. Automatic Google review requests by SMS and email from $${OUR_PRICE}/month.`;
  return {
    title: { absolute: `${title} | ${SITE_NAME}` },
    description,
    alternates: { canonical: `/alternatives/${c.slug}` },
    openGraph: { url: `/alternatives/${c.slug}`, title, description },
  };
}

function faqsFor(c: Competitor) {
  const faqs = [
    {
      q: `Is Review Requests cheaper than ${c.name}?`,
      a:
        c.fromPrice !== null
          ? `Review Requests starts at $${OUR_PRICE}/month. ${c.name}'s pricing page lists plans from $${c.fromPrice}/month (checked ${c.checkedOn}). ${c.name} includes many more tools, so compare what you actually need.`
          : `Review Requests starts at $${OUR_PRICE}/month with published prices. ${c.name} doesn't publish its prices; you get a quote per location. ${c.name} also includes many more tools, so compare what you actually need.`,
    },
    {
      q: "Do I need to sign a contract?",
      a: "No. Review Requests is billed monthly and you can cancel anytime from your dashboard.",
    },
    {
      q: `Can I use Review Requests together with ${c.name}?`,
      a: `Yes. If you keep ${c.name} for other things, just make sure customers aren't asked for a review by both tools.`,
    },
    {
      q: "How do I move my customers over?",
      a: "You don't need to: Review Requests only needs customers when a job is done. Add them by hand, upload a CSV export, or connect your software with the webhook API or n8n. Your existing Google reviews stay on Google.",
    },
    {
      q: "Which review sites does Review Requests support?",
      a: "Google only. Review Requests focuses on getting you Google reviews, because that's where most local customers look first.",
    },
  ];
  return faqs;
}

function Row({ label, us, them }: { label: string; us: ReactNode; them: ReactNode }) {
  return (
    <tr className="border-t border-white/10 align-top">
      <th scope="row" className="py-3 pr-4 text-left text-sm font-medium text-neutral-300">
        {label}
      </th>
      <td className="py-3 pr-4 text-sm text-white">{us}</td>
      <td className="py-3 text-sm text-neutral-400">{them}</td>
    </tr>
  );
}

export default async function AlternativePage({ params }: Props) {
  const c = competitorBySlug((await params).slug);
  if (!c) notFound();
  const signedIn = await isSignedIn();
  const faqs = faqsFor(c);
  const path = `/alternatives/${c.slug}`;
  const others = COMPETITORS.filter((o) => o.slug !== c.slug);

  return (
    <MarketingShell
      signedIn={signedIn}
      jsonLd={[
        faqJsonLd(faqs),
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Alternatives", path: "/alternatives" },
          { name: `${c.name} alternative`, path },
        ]),
      ]}
    >
      <ArticleHeader
        crumb={`${c.name} alternative`}
        eyebrow="Compare"
        title={`Looking for a ${c.name} alternative?`}
        lead={
          <>
            {c.summary} If all you need is more Google reviews, Review Requests does that one thing: every customer gets a text or email with your review
            link after the job, from ${OUR_PRICE}/month, with no sales call and no contract.
          </>
        }
      />

      <div className="mx-auto max-w-3xl space-y-14 px-4 pb-24 sm:px-6">
        <section id="at-a-glance" className="scroll-mt-24">
          <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-[28px]">
            Review Requests vs {c.name} at a glance
          </h2>
          <div className="mt-5 overflow-x-auto rounded-xl border border-white/10 bg-white/[0.02] px-4">
            <table className="w-full min-w-[540px]">
              <thead>
                <tr>
                  <th className="w-[26%] py-3 text-left text-xs font-medium tracking-wider text-neutral-500 uppercase" scope="col">
                    <span className="sr-only">Topic</span>
                  </th>
                  <th className="w-[37%] py-3 text-left text-sm font-semibold text-primary" scope="col">
                    Review Requests
                  </th>
                  <th className="py-3 text-left text-sm font-semibold text-neutral-200" scope="col">
                    {c.name}
                  </th>
                </tr>
              </thead>
              <tbody>
                <Row
                  label="Price"
                  us={`$${PLANS.starter.priceMonthly}/month (${PLANS.starter.monthlyRequests} requests) or $${PLANS.pro.priceMonthly}/month (${PLANS.pro.monthlyRequests} requests)`}
                  them={c.pricing}
                />
                <Row label="Free trial" us={`${TRIAL.days} days, ${TRIAL.requests} requests, no credit card`} them={c.trial} />
                <Row label="Contract" us="None. Monthly, cancel anytime from your dashboard." them={c.contract} />
                <Row label="Getting started" us="Sign up online and add your first customer the same day, no sales call" them={c.gettingStarted} />
                <Row label="Review requests" us="By text (with consent) or email, sent automatically after each job" them={c.reviewFeatures.join("; ")} />
                <Row label="Review sites" us="Google" them={c.reviewSites ?? "Not stated on their pricing page"} />
                <Row label="Other tools" us="None: focused on review requests" them={c.otherAreas.join("; ")} />
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-neutral-500">
            {c.name} information from{" "}
            <a href={c.source} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-2 hover:text-neutral-300">
              {c.name}&apos;s pricing page
            </a>
            , checked on {c.checkedOn}. Prices and plans can change; check their website for current details.
          </p>
        </section>

        <ArticleSection id="when-them" title={`When ${c.name} is the better choice`}>
          <p>
            {c.name} does a lot more than review requests. It&apos;s likely the better fit if:
          </p>
          <Bullets>
            {c.chooseThemIf.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </Bullets>
        </ArticleSection>

        <ArticleSection id="when-us" title="When Review Requests is the better choice">
          <p>Review Requests is for local businesses that want more Google reviews without paying for a platform they won&apos;t fully use:</p>
          <Bullets>
            <li>
              <b>You want reviews, not a suite.</b> One job, done well: the right customer, the right moment, one message.
            </li>
            <li>
              <b>You want to start today.</b> Sign up, paste your Google review link, and add your first customer. No demo or onboarding call needed.
            </li>
            <li>
              <b>You want published, low prices.</b> ${PLANS.starter.priceMonthly}/month for {PLANS.starter.monthlyRequests} requests, $
              {PLANS.pro.priceMonthly}/month for {PLANS.pro.monthlyRequests}. No contract.
            </li>
            <li>
              <b>You want it to work with what you have.</b> Add customers by hand, upload a CSV, or send completed jobs from your own software through the
              webhook API, n8n, or the webhook steps in Zapier and Make.
            </li>
          </Bullets>
          <p>Every plan includes:</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              "Sending 24 hours after the job (adjustable)",
              "Only during your sending hours",
              "Each customer asked at most once every 90 days (adjustable)",
              "Duplicate protection",
              "STOP replies and unsubscribes honored",
              "Your own wording, with live preview and test sends",
              "Click tracking by staff, service and channel",
              "SMS for customers who agreed to texts, email for everyone else",
            ].map((f) => (
              <div key={f} className="flex items-start gap-2 text-sm text-neutral-300">
                <Icon name="check" className="mt-0.5 size-4 shrink-0 text-primary" /> {f}
              </div>
            ))}
          </div>
        </ArticleSection>

        <ArticleSection id="limits" title="What Review Requests doesn't do">
          <p>To be clear about the trade-off, Review Requests does not:</p>
          <Bullets>
            <li>monitor or reply to reviews (you reply in your Google Business Profile);</li>
            <li>collect reviews for Facebook, Yelp or other sites;</li>
            <li>show review widgets on your website;</li>
            <li>include phones, payments, webchat or marketing campaigns.</li>
          </Bullets>
          <p>If you need those, {c.name} or a similar platform is worth the higher price.</p>
        </ArticleSection>

        <ArticleSection id="switch" title="Switching takes a few minutes">
          <Bullets ordered>
            <li>
              Create your account and paste your Google review link. Don&apos;t have it? Use the <TextLink href="/tools/google-review-link">free review link generator</TextLink>.
            </li>
            <li>Choose your wording, or start from our <TextLink href="/templates/review-request">review request templates</TextLink>, and send yourself a test.</li>
            <li>Add customers when jobs are done: by hand, by CSV, or automatically from your software.</li>
            <li>Turn off review requests in {c.name}, so nobody is asked twice.</li>
          </Bullets>
        </ArticleSection>

        <section id="faq" className="scroll-mt-24">
          <h2 className="mb-6 text-2xl font-semibold tracking-tight text-white sm:text-[28px]">Frequently asked questions</h2>
          <Faq items={faqs} />
        </section>

        <CtaBox
          signedIn={signedIn}
          trialDays={TRIAL.days}
          title="Try it free, no sales call"
          text={`${TRIAL.days} days, ${TRIAL.requests} review requests, no credit card. If it's not for you, just don't pick a plan.`}
        />

        <div>
          <h2 className="mb-4 text-lg font-semibold text-white">Other comparisons</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {others.map((o) => (
              <Link key={o.slug} href={`/alternatives/${o.slug}`} className="rounded-xl border border-white/10 bg-white/[0.02] p-4 transition hover:border-primary/40">
                <div className="font-medium text-white">{o.name} alternative</div>
                <p className="mt-1 text-sm text-neutral-400">{o.summary}</p>
              </Link>
            ))}
          </div>
        </div>
        <RelatedResources exclude="" />

        <p className="border-t border-white/10 pt-6 text-xs leading-relaxed text-neutral-500">
          {c.name} is a trademark of its respective owner. Review Requests is not affiliated with, endorsed by or sponsored by {c.name}. Information about{" "}
          {c.name} is taken from its public website as of {c.checkedOn} and may have changed since.
        </p>
      </div>
    </MarketingShell>
  );
}
