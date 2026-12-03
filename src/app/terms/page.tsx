import type { Metadata } from "next";
import Link from "next/link";
import { H2, H3, LegalShell, List, Mail, V } from "@/app/_legal/legal-shell";
import { TRIAL } from "@/lib/billing/plans";
import { operator as o } from "@/lib/legal/operator";

export const metadata: Metadata = { title: "Terms of Use · Review Requests" };

export default function TermsPage() {
  return (
    <LegalShell title="Terms of Use" current="/terms">
      <H2 id="scope">1. Scope and provider</H2>
      <p>
        These Terms of Use govern the use of Review Requests (the &quot;Service&quot;), provided by <V v={o.companyName} />, <V v={o.street} />,{" "}
        <V v={o.postalCity} />, {o.country} (&quot;we&quot;, &quot;us&quot;), by its customers (&quot;you&quot;). By creating an account you accept these
        Terms. Conflicting or additional terms of the customer do not apply unless we have expressly agreed to them in writing.
      </p>
      <p>
        <strong>The Service is offered exclusively to businesses</strong> (entrepreneurs within the meaning of § 14 of the German Civil Code (BGB)), not to
        consumers. By signing up, you confirm that you use the Service for your trade, business or profession.
      </p>

      <H2 id="service">2. The Service</H2>
      <p>
        The Service lets you add customers after a service or visit (manually, by CSV upload or through an API) and automatically sends them a request to
        leave a Google review, by text message (SMS) or email, at the time and in the wording you configure. It also shows statistics such as how many
        recipients opened your review page. The current scope of features is described on our website and in the application.
      </p>
      <p>
        We do not guarantee that recipients will write reviews, that messages will be delivered in every case (delivery depends on mobile carriers, email
        providers and the recipients&apos; devices), or that Google will publish reviews. Clicks on the review link are counted; Google does not tell us
        whether a review was actually written.
      </p>

      <H2 id="account">3. Account</H2>
      <p>
        You must provide accurate information and keep it up to date. Keep your password and API keys confidential and inform us without delay if you
        suspect misuse. You are responsible for all activity under your account and API keys, unless you are not at fault for the misuse. Each account
        belongs to one business.
      </p>

      <H2 id="trial">4. Free trial</H2>
      <p>
        New accounts include a free trial of {TRIAL.days} days with up to {TRIAL.requests} review requests. No payment details are required. The trial ends
        automatically; it does not turn into a paid subscription unless you choose a plan. After the trial, review requests are no longer sent until you
        subscribe; your data remains available in your account.
      </p>

      <H2 id="plans">5. Plans, prices and payment</H2>
      <p>
        Paid plans are billed monthly in advance through our payment provider Stripe. The prices and included monthly review requests shown on our website
        at the time of ordering apply. Prices are net prices; value added tax is added where required by law. Requests beyond your plan&apos;s monthly limit
        are not sent until the next month or until you upgrade.
      </p>
      <p>
        If a payment fails, we may suspend sending after a reasonable grace period during which the payment is retried. We may change prices with at least
        six weeks&apos; notice by email; the change takes effect from your next billing period, and you may cancel before it takes effect.
      </p>

      <H2 id="term">6. Term and cancellation</H2>
      <p>
        Subscriptions run month to month. You can cancel at any time in the billing area of your account; the cancellation takes effect at the end of the
        current billing month, and amounts already paid are not refunded. We may terminate with 30 days&apos; notice to the end of a billing month. The
        right of both parties to terminate for good cause without notice remains unaffected; good cause exists for us in particular if you seriously or
        repeatedly breach section 7.
      </p>
      <p>
        After termination, you can ask us to export your data within 30 days. We then delete your data unless we are legally required to keep it (see our{" "}
        <Link href="/privacy#retention" className="text-primary underline underline-offset-2">
          Privacy Policy
        </Link>
        ).
      </p>

      <H2 id="obligations">7. Your obligations when contacting customers</H2>
      <p>You decide whom the Service contacts, so you are responsible for doing so lawfully. In particular, you must:</p>
      <List>
        <li>
          only add people who are your own customers and for whom you have a valid legal basis to send a review request by the chosen channel. In many
          jurisdictions, review requests count as advertising. In Germany, for example, sending them by email or text message generally requires prior
          consent or must meet the narrow exception in § 7 (3) of the German Act against Unfair Competition (UWG);
        </li>
        <li>
          mark customers as having agreed to receive text messages only if they actually did. In the United States this includes the requirements of the
          Telephone Consumer Protection Act (TCPA), the CAN-SPAM Act and the carriers&apos; rules for business messaging (such as A2P 10DLC registration);
        </li>
        <li>not upload purchased or third-party contact lists, and not use the Service for marketing unrelated to review requests;</li>
        <li>
          comply with Google&apos;s policies for reviews. In particular, do not offer incentives for reviews and do not ask only satisfied customers
          (&quot;review gating&quot;);
        </li>
        <li>not write message texts that are misleading, offensive, unlawful or that infringe the rights of others;</li>
        <li>not attempt to circumvent the Service&apos;s limits, security measures or opt-out handling, and not overload or attack the Service.</li>
      </List>
      <p>
        You indemnify us against claims by third parties, including fines and reasonable legal costs, arising from your culpable breach of these
        obligations. We may suspend sending or block access if there are concrete indications of a serious breach; we will inform you and take your
        legitimate interests into account.
      </p>

      <H3>Review widget and other Google Maps content</H3>
      <p>
        The review link generator, the business search and the review widget use Google Maps Platform. By using these features, you agree to be bound by
        the{" "}
        <a href="https://maps.google.com/help/terms_maps.html" className="underline" target="_blank" rel="noreferrer">
          Google Maps/Google Earth Additional Terms of Service
        </a>{" "}
        and the{" "}
        <a href="https://policies.google.com/privacy" className="underline" target="_blank" rel="noreferrer">
          Google Privacy Policy
        </a>
        . If you embed the review widget, you must:
      </p>
      <List>
        <li>embed it only with the code we provide, and not remove, hide, cover or change the Google Maps logo, author names, photos or links it shows;</li>
        <li>not copy, store, edit or republish the ratings and reviews it shows, for example as text or screenshots on your website;</li>
        <li>not present the reviews it shows as all of your reviews or as selected by you: Google selects up to 5 reviews and the widget says so;</li>
        <li>mention the widget in your website&apos;s privacy policy, since visitors&apos; browsers load author photos from Google&apos;s servers.</li>
      </List>
      <p>
        The widget shows only the reviews and ratings Google provides. We don&apos;t control which reviews Google shows, removes or how it orders them.
        Widget views are limited per month by plan; when the limit is reached, the widget shows only your &quot;Review us on Google&quot; button until the
        next month.
      </p>

      <H2 id="data-processing">8. Your customers&apos; data (data processing)</H2>
      <p>
        When you add your customers&apos; data, you are the controller and we process this data only on your behalf and according to your instructions
        (Art. 28 GDPR). The data processing agreement between you and us forms part of these Terms. It covers in particular: processing only on your
        documented instructions; confidentiality of our staff; appropriate technical and organisational security measures; the use of the sub-processors
        listed in our{" "}
        <Link href="/privacy#recipients" className="text-primary underline underline-offset-2">
          Privacy Policy
        </Link>{" "}
        (we will inform you in advance of changes, and you may object); support with data subject requests and data breach notifications; deletion or
        return of the data at the end of the contract; and your right to audit our compliance. The full agreement is available on request at{" "}
        <Mail v={o.email} />.
      </p>
      <p>
        Opt-outs (STOP replies and unsubscribes) are recorded automatically and honored for all future requests from your account. You may not reverse an
        opt-out without the person&apos;s new consent.
      </p>

      <H2 id="availability">9. Availability and changes to the Service</H2>
      <p>
        We aim for high availability but cannot guarantee uninterrupted operation. Maintenance, security updates and disruptions outside our control (for
        example at our hosting, messaging or payment providers) may cause interruptions. We may develop the Service further and change features, as long
        as the essential functions of your plan remain available and the change is reasonable for you.
      </p>

      <H2 id="liability">10. Liability</H2>
      <p>
        We are liable without limitation for intent and gross negligence, for injury to life, body or health, under the German Product Liability Act, and
        where we have given a guarantee. For slight negligence, we are liable only for the breach of an essential contractual obligation (an obligation
        whose fulfilment makes the proper performance of the contract possible and on which you may regularly rely), and only for the foreseeable damage
        typical for this type of contract. In all other cases, our liability for slight negligence is excluded. These limitations also apply to our
        employees and agents.
      </p>
      <p>
        We are not liable for the content of the messages you configure, for the lawfulness of contacting your customers (section 7), or for decisions
        made by Google, mobile carriers or email providers.
      </p>

      <H2 id="changes">11. Changes to these Terms</H2>
      <p>
        We may change these Terms for valid reasons (for example legal changes or new features). We will send you the changes by email at least six weeks
        before they take effect. If you do not object before then, the changes are deemed accepted; we will point this out in the email. If you object,
        either party may terminate the contract when the changes take effect.
      </p>

      <H2 id="final">12. Final provisions</H2>
      <p>
        These Terms are governed by the laws of the Federal Republic of Germany, excluding the UN Convention on Contracts for the International Sale of
        Goods (CISG). If you are a merchant, a legal entity under public law or have no general place of jurisdiction in Germany, the exclusive place of
        jurisdiction is our registered office; we may also sue you at your general place of jurisdiction. If any provision of these Terms is invalid, the
        validity of the remaining provisions is not affected.
      </p>
      <p>
        Questions about these Terms: <Mail v={o.email} />
      </p>
    </LegalShell>
  );
}
