import type { Metadata } from "next";
import Link from "next/link";
import workflow from "@/lib/docs/n8n-example-workflow.json";
import { CodeBlock } from "../../_components/code-block";
import { Callout, Code, H2, H3, P, Step, Steps, Table } from "../../_components/docs-ui";

export const metadata: Metadata = {
  title: "n8n",
  description: "Install the Review Requests community node for n8n and send a Google review request whenever a job is completed.",
};

const PACKAGE = "n8n-nodes-review-requests";

const samplePayload = `{
  "customer": {
    "name": "Ann Lee",
    "phone": "+12125550142",
    "email": "ann@example.com",
    "smsOptIn": true
  },
  "job": {
    "id": "JOB-2041",
    "completedAt": "2026-12-02T15:30:00-05:00",
    "service": "Water heater repair",
    "technician": "Mia Torres"
  }
}`;

const testCall = `curl -X POST https://YOUR-N8N/webhook/job-completed \\
  -H "Content-Type: application/json" \\
  -d '${samplePayload.replace(/\n\s*/g, " ")}'`;

const sampleOutput = `{
  "status": "scheduled",
  "id": "6b1024a8000041f73be3",
  "channel": "sms",
  "sendAt": "2026-12-03T14:00:00.000Z"
}`;

export default function N8nGuide() {
  return (
    <article className="max-w-3xl space-y-5">
      <div>
        <p className="text-sm font-medium text-primary">Integrations</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">n8n</h1>
        <p className="mt-3 text-lg text-neutral-600">
          Use the Review Requests node in any n8n workflow: when a job is marked done in your CRM, booking or field-service tool, the customer
          automatically gets a Google review request.
        </p>
      </div>

      <Callout title="Requirements">
        <ul className="list-disc space-y-1 pl-5">
          <li>A Review Requests account and an API key.</li>
          <li>
            A <b>self-hosted n8n</b> instance where you&apos;re the owner or an admin. Tested with n8n 2.50.
          </li>
          <li>
            n8n Cloud only allows community nodes that n8n has verified. Until ours is verified, use the{" "}
            <Link href="/docs#webhook-api" className="text-primary underline underline-offset-2">
              Webhook API
            </Link>{" "}
            with n8n&apos;s HTTP Request node instead.
          </li>
        </ul>
      </Callout>

      <H2 id="setup">Set up</H2>
      <Steps>
        <Step id="api-key" title="Create an API key">
          <P>
            In Review Requests, open{" "}
            <Link href="/dashboard/api" className="text-primary underline underline-offset-2">
              Webhook API
            </Link>
            , enter a name like <i>n8n</i> and click <b>Create key</b>. Copy the key now; it&apos;s shown only once.
          </P>
        </Step>
        <Step id="install" title="Install the node">
          <P>
            In n8n, go to <b>Settings → Community nodes → Install</b>, enter the package name below, confirm that you understand the risks of
            installing community code, and click <b>Install</b>.
          </P>
          <CodeBlock label="npm package" code={PACKAGE} />
          <P>
            Running n8n in queue mode, or with community-node installs disabled? Install the package manually as described in{" "}
            <a href="https://docs.n8n.io/integrations/community-nodes/installation/" className="text-primary underline underline-offset-2" target="_blank" rel="noreferrer">
              n8n&apos;s installation guide
            </a>
            .
          </P>
        </Step>
        <Step id="credential" title="Connect your account">
          <P>
            Add a <b>Review Requests</b> node to a workflow (search for &quot;Review Requests&quot;), open <b>Credential to connect with → Create new
            credential</b> and fill in:
          </P>
          <Table
            head={["Field", "Value"]}
            rows={[
              [<b key="f">App URL</b>, <>The address of your Review Requests app, e.g. <Code>https://app.example.com</Code></>],
              [<b key="f">API Key</b>, <>The key from step 1 (<Code>rra_live_…</Code>)</>],
            ]}
          />
          <P>Save. n8n checks the key and shows &quot;Connection tested successfully&quot;.</P>
        </Step>
        <Step id="map" title="Map your fields">
          <P>
            The node has one action, <b>Completed Service → Report</b>. Map the fields from the previous step with expressions (drag a field from
            the input panel, or type <Code>{"{{ $json.… }}"}</Code>):
          </P>
          <Table
            head={["Field", "Required", "Tip"]}
            rows={[
              [<b key="f">Customer Name</b>, "yes", "Full name; the first name is used in the greeting."],
              [<b key="f">Mobile Phone</b>, "phone or email", "Any format; numbers without a country code use the country in your Settings."],
              [<b key="f">Email</b>, "phone or email", "Used when there's no SMS consent or no phone."],
              [<b key="f">SMS Consent</b>, "no", <>Turn on, or map an expression that is <Code>true</Code> only when the customer agreed to texts.</>],
              [<b key="f">Completed At</b>, "no (Additional Fields)", "When the job finished. Empty means now."],
              [<b key="f">External ID</b>, "recommended", "Your job or invoice ID. Makes retries and re-runs safe: the same ID is never asked twice."],
              [<b key="f">Service Type / Staff Name</b>, "no", "Feeds the per-service and per-staff statistics on your dashboard."],
            ]}
          />
        </Step>
      </Steps>

      <H2 id="example">Example workflow</H2>
      <P>
        This workflow receives a &quot;job completed&quot; call from your own system and reports the customer. It&apos;s a good starting point
        for any tool that can send webhooks; swap the trigger for your CRM&apos;s n8n trigger node if it has one.
      </P>
      <div className="rounded-lg border border-line bg-neutral-50 p-4 text-sm">
        <div className="flex flex-wrap items-center gap-2 font-medium text-neutral-800">
          <span className="rounded-md border border-line bg-surface px-2.5 py-1">Webhook · Job completed</span>
          <span className="text-neutral-400">→</span>
          <span className="rounded-md border border-primary/40 bg-primary-subtle px-2.5 py-1 text-primary">Review Requests · Report</span>
        </div>
      </div>
      <H3>Import it</H3>
      <ol className="list-decimal space-y-1.5 pl-5 text-neutral-700">
        <li>
          Copy the JSON below (or{" "}
          <a href="/docs/integrations/n8n/example-workflow.json" className="text-primary underline underline-offset-2">
            download it
          </a>
          ) and paste it into an empty n8n canvas, or use <b>Import from file</b>.
        </li>
        <li>Open the Review Requests node and select your credential.</li>
        <li>
          <b>Publish</b> the workflow. Your system then sends completed jobs to the production webhook URL shown in the Webhook node.
        </li>
      </ol>
      <CodeBlock label="n8n workflow JSON" code={JSON.stringify(workflow, null, 2)} maxHeight="22rem" />
      <H3>Payload your system sends</H3>
      <CodeBlock label="JSON body" code={samplePayload} />
      <P>
        Different field names? Adjust the expressions in the Review Requests node, e.g. <Code>{"{{ $json.body.customer.name }}"}</Code>.
      </P>
      <H3>Try it</H3>
      <CodeBlock label="Test call" code={testCall} />

      <H2 id="results">Results and errors</H2>
      <P>Each input item produces one output item with Review Requests&apos; answer, which later steps can use, e.g. to update your CRM:</P>
      <CodeBlock label="Output" code={sampleOutput} />
      <P>
        <Code>status</Code> is <b>scheduled</b>, <b>skipped</b> (with <Code>reason</Code> and <Code>message</Code>) or <b>duplicate</b>. See{" "}
        <Link href="/docs#after-sending" className="text-primary underline underline-offset-2">
          what happens after you send
        </Link>
        .
      </P>
      <Callout tone="tip" title="Keep going when one customer fails">
        Data that can&apos;t be used (for example neither phone nor email) stops the workflow by default. In the node&apos;s <b>Settings</b> tab, set{" "}
        <b>On Error</b> to <b>Continue</b> to record the error on that item and process the rest. The example workflow already does this.
      </Callout>

      <H2 id="troubleshooting">Troubleshooting</H2>
      <Table
        head={["Problem", "Fix"]}
        rows={[
          [
            "The node doesn't appear after installing",
            "Reload the n8n editor. In queue mode, install the package on every worker and restart them.",
          ],
          [
            "Credential test fails",
            <>Check the App URL (with <Code>https://</Code>, no extra path) and that the key wasn&apos;t revoked. Self-hosted n8n must be able to reach your app.</>,
          ],
          ["“The API key was rejected”", "The key is wrong or revoked. Create a new one and update the credential."],
          ["“Review Requests could not use this customer: …”", "The message says what's missing, e.g. phone or email. Check the mapped expressions on the input item."],
          ["Status “skipped”", <>Not an error: the <Code>message</Code> explains why, e.g. asked recently or no SMS consent.</>],
          ["Status “duplicate”", "The External ID was already reported. Use a unique job ID per service."],
          ["Requests go out at unexpected times", "Completed At without a time zone uses your business time zone; sending also waits for your sending hours."],
          ["Large imports hit “too many requests”", "The API accepts 120 requests per minute. Use Loop Over Items with a Wait node, or the batch endpoint via HTTP Request."],
        ]}
      />

      <H2 id="ai-agents">Use with AI agents</H2>
      <P>
        The node can be used as a tool by n8n&apos;s AI Agent, for example in a chat assistant for your front desk (&quot;Ask Ann Lee for a
        review, she just picked up her car&quot;). The agent fills in the fields from the conversation.
      </P>
    </article>
  );
}
