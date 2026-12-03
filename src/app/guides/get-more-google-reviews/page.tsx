import type { Metadata } from "next";
import { ArticleHeader, ArticleSection, Bullets, Callout, CtaBox, H3, RelatedResources, TextLink, Toc } from "@/app/_landing/article";
import { Faq } from "@/app/_landing/faq";
import { isSignedIn, MarketingShell } from "@/app/_landing/marketing-shell";
import { TRIAL } from "@/lib/billing/plans";
import { SITE_NAME, breadcrumbJsonLd, faqJsonLd, siteUrl } from "@/lib/seo/site";

export const dynamic = "force-dynamic"; // sign-in state is read per request

const PATH = "/guides/get-more-google-reviews";
const TITLE = "How to Get More Google Reviews (10 Steps)";
const DESCRIPTION =
  "A practical guide to getting more Google reviews: your review link, when and how to ask, SMS vs email, templates, replying to reviews and staying within Google's rules.";
const UPDATED = "December 3, 2026";
const UPDATED_ISO = "2026-12-03";

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | ${SITE_NAME}` },
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: { url: PATH, title: TITLE, description: DESCRIPTION, type: "article" },
};

const steps = [
  { id: "profile", label: "1. Claim and complete your profile" },
  { id: "review-link", label: "2. Get your direct review link" },
  { id: "ask-everyone", label: "3. Ask every customer" },
  { id: "timing", label: "4. Ask at the right moment" },
  { id: "channel", label: "5. Pick the right channel" },
  { id: "message", label: "6. Keep the message short" },
  { id: "one-tap", label: "7. Make it one tap" },
  { id: "automate", label: "8. Automate it" },
  { id: "reply", label: "9. Reply to every review" },
  { id: "rules", label: "10. Stay within Google's rules" },
  { id: "mistakes", label: "Common mistakes" },
  { id: "faq", label: "FAQ" },
];

const faqs = [
  {
    q: "How many Google reviews does a business need?",
    a: "There's no magic number. What matters is having more recent reviews than the competitors that show up next to you, and a steady flow of new ones. A few new reviews every month beat a burst of reviews followed by silence.",
  },
  {
    q: "How long does it take for a Google review to appear?",
    a: "Usually within minutes. Sometimes Google holds reviews back for checks, which can take a few days. If reviews never appear, they may have been filtered, for example because many came from the same device or network.",
  },
  {
    q: "Can I buy Google reviews or pay for them?",
    a: "No. Buying reviews or offering anything in exchange for them breaks Google's policies, and Google removes such reviews and can restrict your profile. Some places also treat fake reviews as illegal deceptive advertising.",
  },
  {
    q: "Is it legal to ask for reviews by text message?",
    a: "Yes, if the customer agreed to receive texts from you. Laws such as the TCPA in the US and the GDPR and ePrivacy rules in the EU require consent for marketing messages, and review requests often count as marketing. Without consent, ask by email or in person, and always offer a way to opt out.",
  },
  {
    q: "What should I do about a bad review?",
    a: "Reply calmly and briefly, apologize for the experience, and offer to resolve it offline. Don't argue in public. Only reviews that break Google's policies (spam, offensive content, conflicts of interest) can be reported for removal.",
  },
  {
    q: "Why did some of my reviews disappear?",
    a: "Google's spam filters remove reviews they consider suspicious, for example many reviews in a short time, reviews posted from your own premises or network, or reviews from accounts with unusual activity. Asking every customer steadily over time avoids most of this.",
  },
];

export default async function GetMoreGoogleReviewsGuide() {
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
          { name: "How to get more Google reviews", path: PATH },
        ]),
      ]}
    >
      <ArticleHeader
        crumb="Guides"
        eyebrow="Guide"
        title="How to get more Google reviews"
        lead={
          <>
            Most happy customers would leave a review if someone asked them at the right moment and made it easy. This guide shows you how to do exactly
            that, step by step, without breaking Google&apos;s rules.
          </>
        }
        updated={UPDATED}
      />

      <div className="mx-auto max-w-3xl space-y-14 px-4 pb-24 sm:px-6">
        <Toc items={steps} />

        <ArticleSection id="why" title="Why Google reviews matter">
          <p>
            When people look for a plumber, a dentist or a place to eat nearby, they usually see the map results first, with the star rating and number of
            reviews right next to each business. Reviews shape that first impression, and they&apos;re one of the factors Google itself names for how
            prominent a business is in local results.
          </p>
          <p>
            Recent reviews matter as much as the total: a business with a review from last week looks open, active and trusted. The good news is that
            getting reviews is mostly a habit, not a marketing campaign.
          </p>
        </ArticleSection>

        <ArticleSection id="profile" title="1. Claim and complete your Google Business Profile">
          <p>
            Reviews belong to your Business Profile, so make sure you control it. Search for your business on Google; if you see &ldquo;Own this
            business?&rdquo;, claim and verify it. Then fill in everything customers check before they visit:
          </p>
          <Bullets>
            <li>Correct name, address or service area, phone number and website</li>
            <li>Opening hours, including holidays</li>
            <li>Your main category and the services you offer</li>
            <li>Real photos of your work, your team and your location</li>
          </Bullets>
          <p>A complete profile gets more visits, and more visits mean more customers you can ask.</p>
        </ArticleSection>

        <ArticleSection id="review-link" title="2. Get your direct review link">
          <p>
            Your review link opens your profile with the review form already open, so customers only need to choose the stars and type a few words. Every
            extra click loses people, so never send them to your website or a plain Google Maps link.
          </p>
          <p>
            You&apos;ll find it in your Business Profile under <b>Ask for reviews</b>, or you can create it, with a printable QR code, in our{" "}
            <TextLink href="/tools/google-review-link">free Google review link generator</TextLink>.
          </p>
        </ArticleSection>

        <ArticleSection id="ask-everyone" title="3. Ask every customer, every time">
          <p>
            The biggest reason businesses don&apos;t get reviews is simple: they don&apos;t ask, or they ask only now and then. Customers rarely think of
            leaving a review on their own, unless something went wrong. Asking everyone balances that out.
          </p>
          <p>
            Asking everyone is also what Google requires. Picking only the customers you expect to be happy, or screening people with a &ldquo;Were you
            satisfied?&rdquo; question before showing them the review link, is called <b>review gating</b> and isn&apos;t allowed.
          </p>
        </ArticleSection>

        <ArticleSection id="timing" title="4. Ask at the right moment">
          <p>
            Ask while the experience is fresh: ideally within 24 hours. A week later, the customer has moved on and the request feels like an
            afterthought.
          </p>
          <Bullets>
            <li>
              <b>Home services and repairs:</b> a few hours after the job, once the customer has seen that everything works.
            </li>
            <li>
              <b>Appointments</b> (dentists, clinics, salons): later the same day or the next morning.
            </li>
            <li>
              <b>Restaurants and shops:</b> the same evening or the next day.
            </li>
          </Bullets>
          <p>Avoid sending requests late at night or early in the morning. Respect local quiet hours, especially for text messages.</p>
        </ArticleSection>

        <ArticleSection id="channel" title="5. Pick the right channel: text, email or in person">
          <H3>Text message (SMS)</H3>
          <p>
            Texts are opened quickly and the link is one tap away on the phone the customer will review from, so they usually get the most reviews. You
            need the customer&apos;s consent to text them, and every text should say how to opt out (for example &ldquo;Reply STOP to opt out&rdquo;).
          </p>
          <H3>Email</H3>
          <p>
            Email works for every customer whose address you have, and leaves room for a more personal note. Use a short subject with their name and a
            single, clear button or link. Include an unsubscribe link.
          </p>
          <H3>In person</H3>
          <p>
            Asking face to face is powerful right after a customer compliments you. But people forget, so follow up with the link by text or email, or
            hand them a card with a QR code.
          </p>
          <Callout title="The best of both">
            Text customers who agreed to receive texts and email everyone else. That way nobody is left out and nobody gets a message they didn&apos;t
            agree to.
          </Callout>
        </ArticleSection>

        <ArticleSection id="message" title="6. Keep the message short and personal">
          <p>A good review request has four parts and nothing else:</p>
          <Bullets ordered>
            <li>The customer&apos;s first name</li>
            <li>Your business name, so they know who&apos;s asking</li>
            <li>One short, polite question</li>
            <li>Your review link</li>
          </Bullets>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm">
            <div className="mb-1 text-xs font-medium tracking-wider text-neutral-500 uppercase">Example</div>
            <p className="text-neutral-200">
              Hi Sarah, thanks for choosing Joe&apos;s Plumbing today! Would you take 30 seconds to leave us a Google review? https://g.page/r/…/review
            </p>
          </div>
          <p>
            Find more for texts, emails and what to say in person in our{" "}
            <TextLink href="/templates/review-request">review request templates</TextLink>.
          </p>
        </ArticleSection>

        <ArticleSection id="one-tap" title="7. Make it one tap, everywhere">
          <p>Put your review link and QR code wherever customers already look:</p>
          <Bullets>
            <li>Receipts, invoices and order confirmations</li>
            <li>Your email signature</li>
            <li>A small sign with a QR code at the register, on tables or in the waiting room</li>
            <li>The back of your business card or a leave-behind card after a home visit</li>
            <li>Your website&apos;s contact or thank-you page</li>
          </Bullets>
          <p>
            Don&apos;t set up a tablet at your counter for customers to post reviews on: many reviews from one device look like spam to Google and tend to be
            filtered out.
          </p>
        </ArticleSection>

        <ArticleSection id="automate" title="8. Automate it so it happens every time">
          <p>
            Asking every customer at the right time is easy for a week and hard for a year. Busy days happen, staff change, and the requests stop. The
            businesses with the most reviews don&apos;t rely on memory: they connect asking to something that already happens for every customer, like
            closing a job, an invoice or a checkout.
          </p>
          <p>
            That&apos;s what <TextLink href="/">Review Requests</TextLink> does: you add a customer when the job is done (by hand, from a CSV export, or
            automatically through Zapier, n8n or our API), and 24 hours later they get your request by text or email. It asks each customer only once in a
            while, waits for your sending hours, honors opt-outs and shows you which staff members and services bring the most clicks.
          </p>
        </ArticleSection>

        <ArticleSection id="reply" title="9. Reply to every review">
          <p>
            Replies show future customers that you care, and they encourage others to leave a review too. Keep them short and genuine:
          </p>
          <Bullets>
            <li>
              <b>Positive reviews:</b> thank them by name and mention something specific when you can.
            </li>
            <li>
              <b>Negative reviews:</b> stay calm, apologize for their experience, and offer to sort it out by phone or email. Future customers read your reply
              more closely than the review.
            </li>
          </Bullets>
          <p>Reply within a few days. Never post personal or health details about a customer in a reply.</p>
        </ArticleSection>

        <ArticleSection id="rules" title="10. Stay within Google's rules">
          <p>Asking for reviews is allowed and encouraged. These are not, and can get reviews removed or your profile restricted:</p>
          <Bullets>
            <li>Offering discounts, gifts, free services or prize draws in exchange for reviews</li>
            <li>Review gating: asking only happy customers, or filtering people before sending them to Google</li>
            <li>Writing reviews for your own business, or asking staff, family or friends to</li>
            <li>Buying reviews or using services that post them for you</li>
            <li>Asking customers to change or remove a negative review in exchange for something</li>
          </Bullets>
          <Callout title="Consent for texts and emails" tone="warning">
            Review requests can count as marketing. Only text customers who agreed to receive texts, include opt-out instructions, and stop contacting
            anyone who opts out.
          </Callout>
        </ArticleSection>

        <ArticleSection id="mistakes" title="Common mistakes">
          <Bullets>
            <li>Sending a Google Maps or website link instead of the direct review link</li>
            <li>Asking weeks after the visit</li>
            <li>Long messages with several requests (&ldquo;review us, follow us, book again…&rdquo;)</li>
            <li>Asking the same customer again and again</li>
            <li>Asking in bursts, then stopping for months</li>
            <li>Ignoring reviews, especially the negative ones</li>
          </Bullets>
        </ArticleSection>

        <section id="faq" className="scroll-mt-24">
          <h2 className="mb-6 text-2xl font-semibold tracking-tight text-white sm:text-[28px]">Frequently asked questions</h2>
          <Faq items={faqs} />
        </section>

        <CtaBox
          signedIn={signedIn}
          trialDays={TRIAL.days}
          title="Ask every customer, without thinking about it"
          text="Review Requests sends your review link by text or email after every job, at the right time, once. Set up in minutes, no credit card needed."
        />
        <RelatedResources exclude={PATH} />
      </div>
    </MarketingShell>
  );
}
