import type { Metadata } from "next";
import { ArticleHeader, ArticleSection, Bullets, Callout, CtaBox, RelatedResources, TextLink, Toc } from "@/app/_landing/article";
import { Faq } from "@/app/_landing/faq";
import { isSignedIn, MarketingShell } from "@/app/_landing/marketing-shell";
import { TRIAL } from "@/lib/billing/plans";
import { REVIEW_TEMPLATES } from "@/lib/marketing/review-templates";
import { SITE_NAME, breadcrumbJsonLd, faqJsonLd, siteUrl } from "@/lib/seo/site";
import { TemplateGallery } from "./template-gallery";

export const dynamic = "force-dynamic"; // sign-in state is read per request

const PATH = "/templates/review-request";
const TITLE = "Google Review Request Templates for SMS & Email";
const DESCRIPTION =
  "Copy-ready review request templates for text messages and email, plus what to say in person. Personalize them with your business name and Google review link.";
const UPDATED = "December 3, 2026";
const UPDATED_ISO = "2026-12-03";

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | ${SITE_NAME}` },
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: { url: PATH, title: TITLE, description: DESCRIPTION, type: "article" },
};

const faqs = [
  {
    q: "When should I send a review request?",
    a: "Within 24 hours of the visit or job, while the experience is fresh. For restaurants and shops, the same evening works well; for home services, a few hours after the job is done. Avoid early mornings and late evenings.",
  },
  {
    q: "Is it better to ask by text or by email?",
    a: "Texts are read faster and usually get more clicks, but you need the customer's consent to text them. Email is the safe default for everyone else. Many businesses text customers who opted in and email the rest.",
  },
  {
    q: "Can I send a reminder?",
    a: "One reminder, a few days later, is fine. More than that annoys customers and can lead to complaints. Never contact someone again after they reply STOP or unsubscribe.",
  },
  {
    q: "Can I offer a discount for a review?",
    a: "No. Google doesn't allow incentives of any kind for reviews, and reviews obtained that way can be removed. Ask every customer the same way, without offering anything in return.",
  },
  {
    q: "Should I only ask happy customers?",
    a: "No. Asking only customers you expect to be positive (“review gating”) is against Google's policies. Ask everyone, and reply politely to any criticism.",
  },
  {
    q: "Do I need to add “Reply STOP to opt out” to texts?",
    a: "Carriers and regulations expect business texts to explain how to opt out, so it's good practice to include it. Review Requests adds it automatically and honors STOP replies.",
  },
];

const toc = [
  { id: "sms-templates", label: "Text message templates" },
  { id: "email-templates", label: "Email templates" },
  { id: "in-person", label: "What to say in person" },
  { id: "tips", label: "Tips for more responses" },
  { id: "faq", label: "FAQ" },
];

export default async function ReviewRequestTemplates() {
  const signedIn = await isSignedIn();
  const url = `${siteUrl()}${PATH}`;
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: TITLE,
    description: DESCRIPTION,
    url,
    mainEntityOfPage: url,
    datePublished: UPDATED_ISO,
    dateModified: UPDATED_ISO,
    author: { "@type": "Organization", name: SITE_NAME, url: siteUrl() },
    publisher: { "@type": "Organization", name: SITE_NAME, url: siteUrl() },
  };

  return (
    <MarketingShell
      signedIn={signedIn}
      jsonLd={[
        article,
        faqJsonLd(faqs),
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Review request templates", path: PATH },
        ]),
      ]}
    >
      <ArticleHeader
        crumb="Templates"
        eyebrow="Free templates"
        title="Review request templates for text, email and in person"
        lead={
          <>
            {REVIEW_TEMPLATES.length} ready-to-use messages for asking customers for a Google review. Add your business name and review link below, and
            every template fills in. Copy the one you like, or let Review Requests send it automatically after every job.
          </>
        }
        updated={UPDATED}
      />

      <div className="mx-auto max-w-3xl space-y-16 px-4 pb-24 sm:px-6">
        <Toc items={toc} />
        <TemplateGallery templates={REVIEW_TEMPLATES} />

        <ArticleSection id="tips" title="Tips for more responses">
          <Bullets>
            <li>
              <b>Send it soon.</b> The closer to the visit, the more people respond. Within 24 hours is ideal.
            </li>
            <li>
              <b>Use their first name and your business name.</b> It should read like a message from a person, not a newsletter.
            </li>
            <li>
              <b>Link straight to the review form.</b> Use your direct review link, not your website or a Google Maps link. Get it from the{" "}
              <TextLink href="/tools/google-review-link">free review link generator</TextLink>.
            </li>
            <li>
              <b>One ask, one link.</b> Don&apos;t also ask them to follow you on social media or visit your website.
            </li>
            <li>
              <b>Use straight apostrophes in texts.</b> Curly quotes and emoji switch a text to a different encoding, which cuts the length of each
              message from 160 to 70 characters.
            </li>
            <li>
              <b>Ask everyone.</b> Not just the customers you expect to be happy. It&apos;s fairer, it&apos;s what Google requires, and it makes your reviews
              more believable.
            </li>
          </Bullets>
          <Callout title="Want the full playbook?">
            Timing, channels, replying to reviews and staying within Google&apos;s rules are covered in our guide{" "}
            <TextLink href="/guides/get-more-google-reviews">How to get more Google reviews</TextLink>.
          </Callout>
        </ArticleSection>

        <section id="faq" className="scroll-mt-24">
          <h2 className="mb-6 text-2xl font-semibold tracking-tight text-white sm:text-[28px]">Frequently asked questions</h2>
          <Faq items={faqs} />
        </section>

        <CtaBox
          signedIn={signedIn}
          trialDays={TRIAL.days}
          title="Send these automatically after every job"
          text="Pick a template, paste it into Review Requests, and every customer gets it at the right time, by text or email, once. Opt-outs are handled for you."
        />
        <RelatedResources exclude={PATH} />
      </div>
    </MarketingShell>
  );
}
