import type { Metadata } from "next";
import Link from "next/link";
import { SKIP_REASON_TEXT } from "@/lib/intake/present";
import type { SkipReason } from "@/lib/intake/types";
import { CodeBlock } from "./_components/code-block";
import { Callout, CardLink, Code, H2, H3, P, Table } from "./_components/docs-ui";

export const metadata: Metadata = {
  title: "Integrate Review Requests",
  description: "Connect Review Requests to the tools you already use, so every completed job automatically gets a Google review request.",
};

const skipHelp: Record<SkipReason, string> = {
  no_sms_consent: "Only a phone number was sent and the customer didn't agree to texts. Send an email too, or set SMS consent when they agreed.",
  no_channel: "Neither a usable phone number nor an email address, or the matching channel is turned off in Settings.",
  asked_recently: "This customer was already asked within your cooldown (default 90 days). Change it under Settings → When to ask.",
  too_old: "The service was more than 30 days ago. Old jobs are recorded but not asked about.",
  opted_out: "The customer replied STOP or unsubscribed earlier. They won't be contacted again.",
  subscription_inactive: "Your trial ended or your subscription is inactive. Choose a plan to start sending again.",
  plan_limit: "This month's requests on your plan are used up. Upgrade, or the next ones go out from the 1st.",
};

const curl = `curl -X POST https://YOUR-APP/api/v1/events \\
  -H "Authorization: Bearer rra_live_…" \\
  -H "Content-Type: application/json" \\
  -d '{
    "customerName": "Ann Lee",
    "phone": "+12125550142",
    "smsConsent": true,
    "completedAt": "2026-12-01T14:30:00-05:00",
    "externalId": "JOB-2041"
  }'`;

export default function DocsOverview() {
  return (
    <article className="max-w-3xl space-y-5">
      <div>
        <p className="text-sm font-medium text-primary">Docs</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">Integrate Review Requests</h1>
        <p className="mt-3 text-lg text-neutral-600">
          Your existing software knows when a job is done. Review Requests takes it from there: it waits until the right moment, sends the customer a
          text or email with your Google review link, and shows you who clicked.
        </p>
      </div>

      <H2 id="how-it-works">How it works</H2>
      <ol className="grid gap-3 sm:grid-cols-4">
        {[
          ["Job done", "Your tool reports the customer: name, phone and/or email, and when the job finished."],
          ["Checked", "Duplicates, repeat customers, consent and opt-outs are checked automatically."],
          ["Sent", "24 hours later (adjustable) and only within your sending hours, by SMS or email."],
          ["Tracked", "Clicks on the review link show up on your dashboard."],
        ].map(([title, text], i) => (
          <li key={title} className="rounded-lg border border-line bg-neutral-50 p-4">
            <div className="text-xs font-semibold text-primary">Step {i + 1}</div>
            <div className="mt-1 font-semibold text-neutral-900">{title}</div>
            <p className="mt-1 text-sm text-neutral-600">{text}</p>
          </li>
        ))}
      </ol>

      <H2 id="choose">Choose an integration</H2>
      <div className="grid gap-4 sm:grid-cols-2">
        <CardLink href="/docs/integrations/n8n" icon="zap" title="n8n" text="Install our community node and report jobs from any n8n workflow." note="Available" />
        <CardLink href="/docs#webhook-api" icon="code" title="Your own software" text="Call the Webhook API directly from your app, POS or booking system." />
        <CardLink icon="send" title="Zapier" text="Report completed jobs from thousands of apps." note="Coming soon" />
        <CardLink icon="sliders" title="Make" text="Use our app in Make scenarios. Until then, use Make's HTTP module with the Webhook API." note="Coming soon" />
      </div>
      <P>
        No integration needed to get started: you can always add customers by hand or upload a CSV export from the{" "}
        <Link href="/dashboard/requests" className="text-primary underline underline-offset-2">
          Requests
        </Link>{" "}
        page.
      </P>

      <H2 id="api-keys">API keys</H2>
      <P>
        Every integration authenticates with an API key that belongs to your business. Create one in the app under{" "}
        <Link href="/dashboard/api" className="text-primary underline underline-offset-2">
          Webhook API → API keys
        </Link>
        . Keys start with <Code>rra_live_</Code> and are shown only once.
      </P>
      <Callout tone="tip" title="One key per integration">
        Give each tool its own key (&quot;n8n&quot;, &quot;Booking system&quot;…). You can then see when each key was last used and revoke one without
        breaking the others.
      </Callout>
      <Callout tone="warning">Treat keys like passwords: anyone with a key can add customers to your account. Revoke a key immediately if it leaks.</Callout>

      <H2 id="webhook-api">Webhook API</H2>
      <P>
        All integrations use the same endpoint. You can call it directly from your own software, or from tools like Make&apos;s HTTP module or
        &quot;Webhooks by Zapier&quot;.
      </P>
      <CodeBlock label="Report a completed job" code={curl} />
      <H3>Request</H3>
      <Table
        head={["Field", "Required", "Description"]}
        rows={[
          [<Code key="f">customerName</Code>, "yes", "The customer's name; the first name is used in the greeting."],
          [<Code key="f">phone</Code>, "phone or email", "Mobile number. Without a country code, the country from your Settings is used."],
          [<Code key="f">email</Code>, "phone or email", "Email address."],
          [<Code key="f">smsConsent</Code>, "no", <>Set to <Code>true</Code> only if the customer agreed to texts. Without it, the request goes out by email.</>],
          [<Code key="f">completedAt</Code>, "no", "ISO 8601 time the job finished. Defaults to now. Without a time zone, your business time zone is used."],
          [<Code key="f">externalId</Code>, "recommended", "Your job or invoice number. Sending the same ID again is safe: it's reported as a duplicate."],
          [<><Code>serviceType</Code>, <Code>staffName</Code></>, "no", "Shown in the per-service and per-staff statistics."],
        ]}
      />
      <P>
        To send many jobs at once, post <Code>{`{ "events": [ … ] }`}</Code> with up to 100 events; the response lists a result per event.
      </P>
      <H3>Response</H3>
      <Table
        head={["HTTP status", "Body", "Meaning"]}
        rows={[
          ["201", <Code key="b">{`{ "status": "scheduled", "id", "channel", "sendAt" }`}</Code>, "The request will go out at sendAt."],
          ["201", <Code key="b">{`{ "status": "skipped", "id", "reason", "message" }`}</Code>, "Recorded, but no message will be sent (see below)."],
          ["200", <Code key="b">{`{ "status": "duplicate", "id" }`}</Code>, "This externalId was already reported."],
          ["422", <Code key="b">{`{ "status": "invalid", "errors": [...] }`}</Code>, "The data can't be used, e.g. neither phone nor email."],
          ["401", "—", "Missing, wrong or revoked API key."],
          ["429", "—", "More than 120 requests per minute. Wait for the Retry-After seconds, or send batches."],
        ]}
      />
      <P>
        <Code>GET /api/v1/me</Code> returns the business a key belongs to. Integrations use it to check that a key works.
      </P>

      <H2 id="after-sending">What happens after you send</H2>
      <P>Review Requests protects your customers and your reputation automatically. A reported job can end up as:</P>
      <Table
        head={["Status / reason", "What it means"]}
        rows={[
          [<b key="s">scheduled</b>, "Goes out after your delay (default 24 hours), only between your sending hours."],
          [<b key="s">duplicate</b>, "The same externalId was reported before; nothing new happens."],
          ...(Object.keys(skipHelp) as SkipReason[]).map((r) => [
            <span key={r}>
              <b>skipped</b>: {SKIP_REASON_TEXT[r]}
            </span>,
            skipHelp[r],
          ]),
        ]}
      />
      <Callout title="You're responsible for consent">
        Only report customers you may contact. In many countries review requests count as marketing, so get consent where required. See our{" "}
        <Link href="/terms#obligations" className="text-primary underline underline-offset-2">
          Terms of Use
        </Link>
        .
      </Callout>
    </article>
  );
}
