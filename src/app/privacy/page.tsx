import type { Metadata } from "next";
import Link from "next/link";
import { H2, H3, LegalShell, List, Mail, V } from "@/app/_legal/legal-shell";
import { TRIAL } from "@/lib/billing/plans";
import { operator as o } from "@/lib/legal/operator";

export const metadata: Metadata = { title: "Privacy Policy · Review Requests" };

export default function PrivacyPage() {
  return (
    <LegalShell title="Privacy Policy" current="/privacy">
      <p>
        This policy explains how personal data is processed when you visit our website and use Review Requests (the &quot;Service&quot;), a tool that
        sends review requests by text message (SMS) and email on behalf of businesses. We process personal data in accordance with the EU General Data
        Protection Regulation (GDPR), the German Federal Data Protection Act (BDSG) and the German Telecommunications Digital Services Data Protection Act
        (TDDDG). Section 12 contains additional information for residents of the United States.
      </p>

      <H2 id="controller">1. Who is responsible</H2>
      <p>The controller for the processing described in this policy is:</p>
      <p>
        <V v={o.companyName} />
        <br />
        <V v={o.street} />
        <br />
        <V v={o.postalCity} />
        <br />
        {o.country}
        <br />
        Email: <Mail v={o.email} />
      </p>
      <p>We have not appointed a data protection officer because we are not legally required to. For any privacy question, write to the email address above.</p>

      <H2 id="roles">2. Two roles: our customers&apos; data and their customers&apos; data</H2>
      <p>The Service handles two kinds of personal data, and our role differs:</p>
      <List>
        <li>
          <strong>Data of our customers</strong> (the businesses and the people who use their accounts) and of website visitors: we decide how this data is
          used and are the <strong>controller</strong>. Sections 3 to 11 describe this processing.
        </li>
        <li>
          <strong>Data of our customers&apos; customers</strong> (the people a business asks for a review, &quot;end customers&quot;): the business decides
          whom to contact and why, and is the controller. We process this data only <strong>on the business&apos;s behalf and instructions</strong> as a
          processor under Art. 28 GDPR, based on a data processing agreement that forms part of our{" "}
          <Link href="/terms#data-processing" className="text-primary underline underline-offset-2">
            Terms of Use
          </Link>
          . Section 10 explains what this involves.
        </li>
      </List>
      <p>
        <strong>If you received a review request</strong> and have questions about your data, please contact the business that sent it. You can always
        reply STOP to a text message or use the unsubscribe link in an email to stop further requests from that business.
      </p>

      <H2 id="website">3. Visiting our website</H2>
      <p>
        When you open our website, our server automatically processes technical data that your browser sends: IP address, date and time of the request,
        page requested, referring page, browser type and operating system. We need this to deliver the website and to keep it secure (for example to
        detect attacks). The legal basis is our legitimate interest in a secure, working website (Art. 6 (1) (f) GDPR). Server logs are deleted after at
        most 30 days, unless a specific incident needs to be investigated.
      </p>
      <p>
        Our fonts are served from our own server. No data is sent to Google Fonts or similar services when you view our pages. We do not use analytics,
        advertising or tracking tools.
      </p>

      <H2 id="cookies">4. Cookies and local storage</H2>
      <p>We only store what is necessary to provide the Service you ask for:</p>
      <List>
        <li>
          <strong>Session cookie</strong> (<code>rra_session</code>): keeps you signed in. It is set only when you sign in, can&apos;t be read by scripts,
          and is deleted when you sign out or the session expires.
        </li>
        <li>
          <strong>Theme setting</strong> (local storage, <code>theme</code>): remembers whether you chose light or dark mode. It stays in your browser and is
          never sent to us.
        </li>
        <li>
          <strong>Review link</strong> (local storage, <code>rra_review_link</code>): set only when you use our free review link generator, so that sign-up
          and the template pages can fill in your link. It stays in your browser until you clear it.
        </li>
      </List>
      <p>
        All of these are strictly necessary for a service you have explicitly requested, so no consent is required (§ 25 (2) no. 2 TDDDG). The related processing
        is based on Art. 6 (1) (b) and (f) GDPR. We do not use cookies for tracking or advertising.
      </p>

      <H2 id="account">5. Your account</H2>
      <p>To create and use an account we process:</p>
      <List>
        <li>Your name and email address, and your password, which is stored only as a secure hash.</li>
        <li>
          If you sign in with Google: your name and email address as provided by Google, and the fact that you signed in with Google. Google receives the
          information that you are signing in to our Service. Google&apos;s privacy policy applies to its part.
        </li>
        <li>If you sign in with a link sent by email: your email address, to send you the link.</li>
        <li>
          Your business details and settings: business name, Google review link, country, time zone, sending preferences, message texts and API keys
          (stored only as a hash).
        </li>
      </List>
      <p>
        We process this data to provide the Service under our contract with you (Art. 6 (1) (b) GDPR). We also use your email address to send you
        messages that are necessary for your account, such as sign-in links and important notices about the Service or your subscription.
      </p>

      <H2 id="billing">6. Free trial, subscriptions and payments</H2>
      <p>
        The free trial ({TRIAL.days} days) does not require payment details. When you choose a paid plan, payment is handled by <strong>Stripe</strong>{" "}
        (Stripe Payments Europe, Ltd., 1 Grand Canal Street Lower, Dublin 2, Ireland). You enter your payment details directly on Stripe&apos;s pages; we
        never see or store full card numbers. From Stripe we receive and store a customer ID, your plan, subscription status and billing period. Stripe
        also processes data for fraud prevention and to meet its own legal obligations, as its own controller.
      </p>
      <p>
        The legal basis is the performance of our contract (Art. 6 (1) (b) GDPR). Invoices and accounting records are kept for the retention periods
        required by German commercial and tax law, generally up to 10 years (Art. 6 (1) (c) GDPR together with § 147 AO and § 257 HGB).
      </p>

      <H2 id="security">7. Security measures</H2>
      <p>
        To protect accounts against password guessing and abuse, we count sign-in attempts, sign-in link requests, test messages and API calls per email
        address, IP address or business for short periods. These counters are stored only as one-way hashes, so they don&apos;t contain the email or IP
        address in readable form, and are deleted about one hour after their time window ends. The legal basis is our legitimate interest in protecting
        the Service and its users (Art. 6 (1) (f) GDPR). All connections to the Service are encrypted (TLS).
      </p>

      <H2 id="recipients">8. Service providers we use</H2>
      <p>
        We use carefully selected service providers who process personal data on our behalf, under data processing agreements (Art. 28 GDPR), and only
        as far as needed for their task:
      </p>
      <List>
        <li>
          <strong>Hosting:</strong> <V v={o.hosting.provider} />. Server location: <V v={o.hosting.location} />. Runs our website and application.
        </li>
        <li>
          <strong>Appwrite Cloud:</strong> database, user accounts and sign-in, including sending sign-in emails. Region: <V v={o.appwriteRegion} />.
        </li>
        <li>
          <strong>Twilio</strong> (Twilio Inc., USA): sends text messages (SMS). It receives the recipient&apos;s phone number and the message text.
        </li>
        <li>
          <strong>Resend</strong> (USA): sends emails. It receives the recipient&apos;s email address and the email content.
        </li>
        <li>
          <strong>Stripe</strong> (see section 6): payments and subscriptions.
        </li>
        <li>
          <strong>Google</strong> (Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland): only if you choose to sign in with Google.
        </li>
      </List>

      <p>
        <strong>Google Maps Platform</strong> (Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland): our free review link generator
        and the review widget use the Google Places API. For the business search, our server sends Google the search text you enter; for the review
        widget, it sends the business&apos;s Google Place ID. We don&apos;t send Google your IP address or other data about you in these requests. Google
        processes this data under its own responsibility; see the{" "}
        <a href="https://policies.google.com/privacy" className="underline" target="_blank" rel="noreferrer">
          Google Privacy Policy
        </a>
        .
      </p>

      <H2 id="transfers">9. Transfers outside the EU</H2>
      <p>
        Some providers (Twilio, Resend and, in some cases, Stripe and Google, including Google Maps Platform) are based in the United States or may process data there. Such transfers take
        place only where the provider is certified under the EU-U.S. Data Privacy Framework (adequacy decision of the European Commission, Art. 45 GDPR)
        or, if not, on the basis of the EU Standard Contractual Clauses (Art. 46 (2) (c) GDPR) with additional safeguards where necessary. You can ask us
        for a copy of these safeguards.
      </p>

      <H2 id="end-customers">10. Data of the businesses&apos; customers (end customers)</H2>
      <p>On behalf of each business, and only according to its settings and instructions, the Service processes:</p>
      <List>
        <li>Contact details: name, mobile number and/or email address, and whether the person agreed to receive text messages.</li>
        <li>Details of the service: date of the visit or job and, if the business provides them, staff member, type of service and a reference number.</li>
        <li>
          Delivery information: when a request was scheduled and sent, through which channel, delivery errors, and the time of the first click on the review
          link. The review link forwards to the business&apos;s Google review page; we don&apos;t set cookies on it and don&apos;t learn whether a review was
          written.
        </li>
        <li>Opt-outs: phone numbers and email addresses that replied STOP or unsubscribed, so they are never contacted again by that business.</li>
      </List>
      <p>
        The business is responsible for having a legal basis to contact its customers (for example their consent). The business can remove requests that
        haven&apos;t been sent and can ask us to delete its data at any time. People who want to exercise their rights regarding this data should contact
        the business; we support the business in answering such requests.
      </p>

      <H3>Review widget on business websites</H3>
      <p>
        Businesses can embed our review widget on their own websites. When a visitor&apos;s browser shows the widget, it loads the widget from our server
        and asks our server for the business&apos;s current Google rating and reviews, which our server fetches from Google at that moment. We don&apos;t
        store these reviews. To prevent abuse and to count the business&apos;s monthly widget views, we briefly count requests per IP address (only a hash
        of the address is stored, and the counter is deleted about one hour after its 10-minute window) and per business per month (without any data
        about visitors). Profile photos of review authors are loaded by the visitor&apos;s browser directly from Google&apos;s servers, so Google receives
        the visitor&apos;s IP address; Google&apos;s privacy policy applies to that. The business that embeds the widget decides to use it on its website
        and should mention it in its own privacy policy.
      </p>

      <H2 id="retention">11. How long we keep data</H2>
      <List>
        <li>
          Account and business data: for as long as the account exists. When you delete your account, it is removed from the Service immediately; any
          remaining copies (for example in backups) are deleted within 30 days.
        </li>
        <li>End-customer data and delivery information: for as long as the business&apos;s account exists, or until the business removes it.</li>
        <li>Opt-out lists: as long as needed to make sure opted-out people are not contacted again by that business.</li>
        <li>Billing records: as required by law (generally up to 10 years).</li>
        <li>Server logs: at most 30 days. Security counters: about one hour after their time window.</li>
      </List>
      <p>
        You can delete your account at any time under Settings → Danger zone, or ask us to do it by emailing <Mail v={o.email} />.
      </p>

      <H2 id="rights">12. Your rights</H2>
      <H3>Under the GDPR</H3>
      <p>You have the right to:</p>
      <List>
        <li>access the personal data we hold about you (Art. 15 GDPR);</li>
        <li>have incorrect data corrected (Art. 16 GDPR);</li>
        <li>have your data deleted (Art. 17 GDPR) or its processing restricted (Art. 18 GDPR);</li>
        <li>receive your data in a common, machine-readable format (Art. 20 GDPR);</li>
        <li>
          <strong>object</strong> at any time to processing based on our legitimate interests, on grounds relating to your particular situation (Art. 21
          GDPR);
        </li>
        <li>withdraw any consent you gave, with effect for the future (Art. 7 (3) GDPR);</li>
        <li>
          lodge a complaint with a data protection supervisory authority (Art. 77 GDPR), for example the one responsible for us: <V v={o.supervisoryAuthority} />.
        </li>
      </List>
      <p>
        To exercise your rights, email <Mail v={o.email} />.
      </p>
      <H3>For residents of the United States</H3>
      <p>
        Residents of California and other US states with consumer privacy laws may have the right to know which personal information we collect and how we
        use it, to access it, to have it corrected or deleted, and not to be discriminated against for exercising these rights. The categories of
        personal information we collect and our purposes are described in sections 3 to 7. We do not sell personal information, and we do not share it
        for cross-context behavioral advertising. To make a request, email <Mail v={o.email} />. We will verify your request and respond within the time
        required by law.
      </p>

      <H2 id="other">13. Other information</H2>
      <p>
        You are not required to provide personal data, but without the data described in section 5 we cannot provide an account. We do not use automated
        decision-making, including profiling, that has legal or similarly significant effects on you (Art. 22 GDPR). The Service is intended for
        businesses and is not directed at children.
      </p>
      <p>
        We may update this policy when the Service or the law changes. The current version is always available on this page, and we will inform
        customers of significant changes by email.
      </p>
    </LegalShell>
  );
}
