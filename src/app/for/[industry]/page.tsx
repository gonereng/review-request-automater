import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleHeader, ArticleSection, Bullets, CtaBox, RelatedResources, TextLink } from "@/app/_landing/article";
import { CopyButton } from "@/app/_landing/copy-button";
import { Faq } from "@/app/_landing/faq";
import { isSignedIn, MarketingShell } from "@/app/_landing/marketing-shell";
import { Icon } from "@/app/dashboard/_components/icon";
import { PLANS, TRIAL } from "@/lib/billing/plans";
import { INDUSTRIES, industryBySlug, type Industry } from "@/lib/marketing/industries";
import { SITE_NAME, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo/site";

export const dynamic = "force-dynamic"; // sign-in state is read per request

type Props = { params: Promise<{ industry: string }> };

/** "auto repair shops" → "Auto Repair Shops" (keeps acronyms like HVAC). */
const titleCase = (s: string) => s.replace(/\b[a-z]+/g, (w) => (w === "and" ? w : w.charAt(0).toUpperCase() + w.slice(1)));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const ind = industryBySlug((await params).industry);
  if (!ind) return {};
  const title = `Google Review Requests for ${titleCase(ind.name)}`;
  const description = `${ind.lead} From $${PLANS.starter.priceMonthly}/month, ${TRIAL.days}-day free trial.`;
  return {
    title: { absolute: `${title} | ${SITE_NAME}` },
    description,
    alternates: { canonical: `/for/${ind.slug}` },
    openGraph: { url: `/for/${ind.slug}`, title, description },
  };
}

/** Shared answers every industry page gets after its own FAQs. */
function faqsFor(ind: Industry) {
  return [
    ...ind.faqs,
    {
      q: `How much does Review Requests cost for ${ind.name}?`,
      a: `$${PLANS.starter.priceMonthly}/month for up to ${PLANS.starter.monthlyRequests} review requests, or $${PLANS.pro.priceMonthly}/month for up to ${PLANS.pro.monthlyRequests}. No contract, and a ${TRIAL.days}-day free trial with ${TRIAL.requests} requests and no credit card.`,
    },
    {
      q: "Do my customers need to agree to text messages?",
      a: "Yes. Texts only go to customers you've marked as having agreed to receive texts; everyone else gets an email. Every text includes opt-out instructions, and STOP replies are honored automatically.",
    },
  ];
}

/** Template text with its {placeholders} highlighted. */
function WithPlaceholders({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\{(?:first_name|business|link)\})/).map((part, i) =>
        i % 2 ? (
          <span key={i} className="rounded bg-primary/15 px-1 font-mono text-[13px] text-primary">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}

function MessageExample({ label, subject, body }: { label: string; subject?: string; body: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="text-xs font-medium tracking-wider text-neutral-500 uppercase">{label}</div>
        <CopyButton text={subject ? `Subject: ${subject}\n\n${body}` : body} label="Copy template" />
      </div>
      <div className="mt-3 rounded-lg border border-white/[0.07] bg-[#0f0d0c] p-4 text-sm leading-relaxed text-neutral-200">
        {subject && (
          <p className="mb-3 border-b border-white/[0.07] pb-3">
            <span className="text-neutral-500">Subject: </span>
            <WithPlaceholders text={subject} />
          </p>
        )}
        <p className="break-words whitespace-pre-wrap">
          <WithPlaceholders text={body} />
        </p>
      </div>
    </div>
  );
}

export default async function IndustryPage({ params }: Props) {
  const ind = industryBySlug((await params).industry);
  if (!ind) notFound();
  const signedIn = await isSignedIn();
  const faqs = faqsFor(ind);
  const path = `/for/${ind.slug}`;

  return (
    <MarketingShell
      signedIn={signedIn}
      jsonLd={[
        faqJsonLd(faqs),
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Industries", path: "/for" },
          { name: ind.label, path },
        ]),
      ]}
    >
      <ArticleHeader crumb={ind.label} eyebrow={`For ${ind.name}`} title={ind.headline} lead={ind.lead} />

      <div className="mx-auto max-w-3xl space-y-14 px-4 pb-24 sm:px-6">
        <div className="-mt-4 flex flex-wrap gap-3">
          <Link
            href={signedIn ? "/dashboard" : "/signup"}
            className="lp-glow inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-medium text-white transition hover:bg-primary-hover"
          >
            {signedIn ? "Go to dashboard" : `Start your ${TRIAL.days}-day free trial`} <Icon name="arrowRight" />
          </Link>
          <span className="self-center text-sm text-neutral-500">From ${PLANS.starter.priceMonthly}/month · no credit card · no contract</span>
        </div>

        <ArticleSection id="why" title={`Why Google reviews matter for ${ind.name}`}>
          {ind.why.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </ArticleSection>

        <ArticleSection id="how" title="How it works">
          <Bullets ordered>
            <li>
              <b>The job is done.</b> {ind.intake}
            </li>
            <li>
              <b>Review Requests waits for the right moment.</b> {ind.timing}
            </li>
            <li>
              <b>Your {ind.customer} gets one short message</b> by text (if they agreed to texts) or email, with a one-tap link to your Google review form.
            </li>
            <li>
              <b>You see who clicked</b>, broken down by {ind.tracking.staffLabel} and by service, e.g. {ind.tracking.services.join(", ")}.
            </li>
          </Bullets>
        </ArticleSection>

        <ArticleSection id="templates" title={`Review request templates for ${ind.name}`}>
          <p>
            Ready to use as they are, or as a starting point. They use the same placeholders as Review Requests, which fills in each {ind.customer}&apos;s
            first name, your business name and your review link. More in our <TextLink href="/templates/review-request">template library</TextLink>.
          </p>
          <MessageExample label="Text message" body={ind.sms} />
          <MessageExample label="Email" subject={ind.emailSubject} body={ind.emailBody} />
        </ArticleSection>

        <ArticleSection id="tips" title={`Tips for ${ind.name}`}>
          <div className="grid gap-3 sm:grid-cols-3">
            {ind.tips.map((t) => (
              <div key={t.title} className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <div className="font-medium text-white">{t.title}</div>
                <p className="mt-1 text-sm text-neutral-400">{t.text}</p>
              </div>
            ))}
          </div>
        </ArticleSection>

        <ArticleSection id="included" title="Built in, so you don't have to think about it">
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              "Sending hours: no messages at night",
              "Each customer asked at most once every 90 days (adjustable)",
              "The same job reported twice is only asked once",
              "STOP replies and unsubscribes honored",
              "Your own wording, with live preview and test sends",
              "Jobs older than 30 days are never asked about",
            ].map((f) => (
              <div key={f} className="flex items-start gap-2 text-sm text-neutral-300">
                <Icon name="check" className="mt-0.5 size-4 shrink-0 text-primary" /> {f}
              </div>
            ))}
          </div>
        </ArticleSection>

        <section id="faq" className="scroll-mt-24">
          <h2 className="mb-6 text-2xl font-semibold tracking-tight text-white sm:text-[28px]">Frequently asked questions</h2>
          <Faq items={faqs} />
        </section>

        <CtaBox
          signedIn={signedIn}
          trialDays={TRIAL.days}
          title={`More Google reviews for your ${ind.label === "Dentists" ? "practice" : "business"}, on autopilot`}
          text={`Set up in minutes. ${TRIAL.days}-day free trial with ${TRIAL.requests} review requests, no credit card.`}
        />

        <div>
          <h2 className="mb-4 text-lg font-semibold text-white">Other industries</h2>
          <div className="flex flex-wrap gap-2">
            {INDUSTRIES.filter((o) => o.slug !== ind.slug).map((o) => (
              <Link
                key={o.slug}
                href={`/for/${o.slug}`}
                className="rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-neutral-300 transition hover:border-primary/40 hover:text-white"
              >
                {o.label}
              </Link>
            ))}
          </div>
        </div>
        <RelatedResources exclude="" />
      </div>
    </MarketingShell>
  );
}
