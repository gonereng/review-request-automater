"use client";

import { useActionState, useMemo, useState } from "react";
import {
  DEFAULT_EMAIL_BODY,
  DEFAULT_EMAIL_SUBJECT,
  DEFAULT_SMS_TEMPLATE,
  TEMPLATE_LIMITS,
  emailContent,
  smsBody,
  smsSegments,
} from "@/lib/sender/templates";
import { saveMessages, saveProfile, saveSending, sendTestAction, type SettingsState, type TestSendState } from "./actions";

const input = "w-full rounded-md border border-neutral-300 bg-surface px-3 py-2 text-base focus:border-primary focus:outline-none";
const label = "block space-y-1";
const labelText = "text-sm font-medium";
const hint = "text-xs text-neutral-500";

function SaveBar({ state, pending }: { state: SettingsState; pending: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-3 pt-2">
      <button disabled={pending} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50">
        {pending ? "Saving…" : "Save"}
      </button>
      <span aria-live="polite" className="text-sm">
        {!pending && state?.ok && <span className="text-emerald-700">✓ Saved</span>}
        {!pending && state?.error && <span className="text-red-700">{state.error}</span>}
      </span>
    </div>
  );
}

// ---- Business ----------------------------------------------------------------------------

export function ProfileForm({
  initial,
  countries,
  timezones,
}: {
  initial: { name: string; googleReviewUrl: string; country: string; timezone: string };
  countries: { code: string; name: string }[];
  timezones: string[];
}) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveProfile, null);
  return (
    <form action={action} className="space-y-4">
      <label className={label}>
        <span className={labelText}>Business name</span>
        <input name="name" required maxLength={120} defaultValue={initial.name} className={input} />
      </label>
      <label className={label}>
        <span className={labelText}>Google review link</span>
        <input name="googleReviewUrl" type="url" required defaultValue={initial.googleReviewUrl} className={input} />
        <span className={hint}>
          Where customers land after tapping the link.{" "}
          <a href={initial.googleReviewUrl} target="_blank" rel="noreferrer" className="underline">
            Test it
          </a>
        </span>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>
          <span className={labelText}>Country</span>
          <select name="country" defaultValue={initial.country} className={input}>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
          <span className={hint}>Phone numbers without a country code are read as this country</span>
        </label>
        <label className={label}>
          <span className={labelText}>Time zone</span>
          <select name="timezone" defaultValue={initial.timezone} className={input}>
            {timezones.map((tz) => (
              <option key={tz} value={tz}>
                {tz.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
      </div>
      <SaveBar state={state} pending={pending} />
    </form>
  );
}

// ---- When to ask -------------------------------------------------------------------------

const DELAYS = [
  [1, "1 hour"],
  [2, "2 hours"],
  [4, "4 hours"],
  [12, "12 hours"],
  [24, "24 hours"],
  [48, "2 days"],
  [72, "3 days"],
  [168, "1 week"],
] as const;
const COOLDOWNS = [
  [0, "After every visit"],
  [30, "At most once a month"],
  [90, "At most every 3 months"],
  [180, "At most every 6 months"],
  [365, "At most once a year"],
] as const;
const hourLabel = (h: number) => `${String(h).padStart(2, "0")}:00`;

/** Keeps a saved value selectable even if it isn't one of the presets. */
function withCurrent(options: readonly (readonly [number, string])[], current: number, fmt: (n: number) => string) {
  return options.some(([v]) => v === current) ? options : [...options, [current, fmt(current)] as const].sort((a, b) => a[0] - b[0]);
}

export function SendingForm({
  initial,
  timezone,
}: {
  initial: { delayHours: number; sendWindowStart: number; sendWindowEnd: number; cooldownDays: number; smsEnabled: boolean; emailEnabled: boolean };
  timezone: string;
}) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveSending, null);
  return (
    <form action={action} className="space-y-5">
      <label className={label}>
        <span className={labelText}>Wait after the service</span>
        <select name="delayHours" defaultValue={initial.delayHours} className={input}>
          {withCurrent(DELAYS, initial.delayHours, (n) => `${n} hours`).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <span className={hint}>
          24 hours works best: the visit is fresh, but the customer has had time to see the result. Applies to customers added from now
          on; already scheduled requests keep their time.
        </span>
      </label>

      <fieldset className="space-y-1">
        <legend className={labelText}>Only send between</legend>
        <div className="flex items-center gap-2">
          <select name="sendWindowStart" defaultValue={initial.sendWindowStart} aria-label="Earliest hour" className={input}>
            {Array.from({ length: 24 }, (_, h) => (
              <option key={h} value={h}>
                {hourLabel(h)}
              </option>
            ))}
          </select>
          <span className="text-sm text-neutral-500">and</span>
          <select name="sendWindowEnd" defaultValue={initial.sendWindowEnd} aria-label="Latest hour" className={input}>
            {Array.from({ length: 24 }, (_, i) => i + 1).map((h) => (
              <option key={h} value={h}>
                {hourLabel(h)}
              </option>
            ))}
          </select>
        </div>
        <span className={hint}>
          {timezone.replaceAll("_", " ")} time. Requests that fall outside these hours wait until the next morning. This also applies to requests that are already scheduled.
        </span>
      </fieldset>

      <label className={label}>
        <span className={labelText}>Ask the same customer</span>
        <select name="cooldownDays" defaultValue={initial.cooldownDays} className={input}>
          {withCurrent(COOLDOWNS, initial.cooldownDays, (n) => `At most every ${n} days`).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <span className={hint}>We recommend every 3 months at most: regulars get annoyed by repeat requests.</span>
      </label>

      <fieldset className="space-y-2">
        <legend className={labelText}>Channels</legend>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="smsEnabled" defaultChecked={initial.smsEnabled} className="mt-0.5 size-4" />
          <span>
            Text message (SMS)
            <span className={`block ${hint}`}>Only to customers who agreed to texts. Usually gets more reviews.</span>
          </span>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="emailEnabled" defaultChecked={initial.emailEnabled} className="mt-0.5 size-4" />
          <span>
            Email
            <span className={`block ${hint}`}>Used when SMS isn&apos;t possible.</span>
          </span>
        </label>
      </fieldset>

      <SaveBar state={state} pending={pending} />
    </form>
  );
}

// ---- Messages ----------------------------------------------------------------------------

const SAMPLE = { customerName: "Ann Lee", linkToken: "Xb3kP9qLm2Zt" };

function PlaceholderHelp() {
  return (
    <p className={hint}>
      Placeholders: <code className="rounded bg-neutral-100 px-1">{"{first_name}"}</code> customer&apos;s first name,{" "}
      <code className="rounded bg-neutral-100 px-1">{"{business}"}</code> your business name,{" "}
      <code className="rounded bg-neutral-100 px-1">{"{link}"}</code> the review link.
    </p>
  );
}

function ResetButton({ onClick, show }: { onClick: () => void; show: boolean }) {
  if (!show) return null;
  return (
    <button type="button" onClick={onClick} className="text-xs text-neutral-600 underline-offset-2 hover:underline">
      Reset to default
    </button>
  );
}

export function MessagesForm({
  initial,
  businessName,
  appUrl,
  ownerEmail,
}: {
  initial: { smsTemplate: string; emailSubject: string; emailBody: string };
  businessName: string;
  appUrl: string;
  ownerEmail: string;
}) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveMessages, null);
  const [sms, setSms] = useState(initial.smsTemplate);
  const [subject, setSubject] = useState(initial.emailSubject);
  const [body, setBody] = useState(initial.emailBody);

  const business = { name: businessName, smsTemplate: sms, emailSubject: subject, emailBody: body };
  const smsPreview = smsBody(business, SAMPLE, appUrl);
  const seg = smsSegments(smsPreview);
  const email = useMemo(() => emailContent({ name: businessName, emailSubject: subject, emailBody: body }, SAMPLE, appUrl), [businessName, subject, body, appUrl]);

  return (
    <div className="space-y-6">
      <form action={action} className="space-y-6">
        <PlaceholderHelp />

        <div className="grid gap-4 lg:grid-cols-2">
          <label className={label}>
            <span className="flex items-baseline justify-between">
              <span className={labelText}>Text message</span>
              <ResetButton show={sms !== DEFAULT_SMS_TEMPLATE} onClick={() => setSms(DEFAULT_SMS_TEMPLATE)} />
            </span>
            <textarea name="smsTemplate" rows={5} maxLength={TEMPLATE_LIMITS.sms} value={sms} onChange={(e) => setSms(e.target.value)} className={input} />
            <span className={hint}>“Reply STOP to opt out.” is added automatically if your text doesn&apos;t mention STOP.</span>
          </label>
          <div className="space-y-1">
            <span className={labelText}>Preview</span>
            <div className="rounded-2xl bg-neutral-100 p-3">
              <p className="max-w-xs whitespace-pre-wrap break-words rounded-2xl rounded-bl-sm bg-surface px-3 py-2 text-sm shadow-sm">{smsPreview}</p>
            </div>
            <p className={`text-xs ${seg.segments > 1 ? "text-amber-700" : "text-neutral-500"}`}>
              {seg.length} characters · {seg.segments} SMS segment{seg.segments > 1 ? "s" : ""}
              {seg.encoding === "UCS-2" && " (special characters or emoji shorten each segment to 70 characters)"}
              {seg.segments > 1 && ". Carriers bill each segment, so shorter is cheaper."}
            </p>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-4">
            <label className={label}>
              <span className="flex items-baseline justify-between">
                <span className={labelText}>Email subject</span>
                <ResetButton show={subject !== DEFAULT_EMAIL_SUBJECT} onClick={() => setSubject(DEFAULT_EMAIL_SUBJECT)} />
              </span>
              <input name="emailSubject" maxLength={TEMPLATE_LIMITS.emailSubject} value={subject} onChange={(e) => setSubject(e.target.value)} className={input} />
            </label>
            <label className={label}>
              <span className="flex items-baseline justify-between">
                <span className={labelText}>Email text</span>
                <ResetButton show={body !== DEFAULT_EMAIL_BODY} onClick={() => setBody(DEFAULT_EMAIL_BODY)} />
              </span>
              <textarea name="emailBody" rows={10} maxLength={TEMPLATE_LIMITS.emailBody} value={body} onChange={(e) => setBody(e.target.value)} className={input} />
              <span className={hint}>
                Put <code className="rounded bg-neutral-100 px-1">{"{link}"}</code> on its own line to show a “Leave a review” button there. An unsubscribe link is
                always added at the bottom.
              </span>
            </label>
          </div>
          <div className="space-y-1">
            <span className={labelText}>Preview</span>
            <div className="overflow-hidden rounded-md border border-line">
              <div className="border-b border-neutral-200 bg-surface px-3 py-2 text-sm">
                <span className="text-neutral-500">From:</span> {businessName}
                <br />
                <span className="text-neutral-500">Subject:</span> <span className="font-medium">{email.subject}</span>
              </div>
              {/* Sandboxed: renders the exact email HTML without running anything. */}
              <iframe title="Email preview" sandbox="" srcDoc={email.html} className="h-[26rem] w-full bg-neutral-100" />
            </div>
          </div>
        </div>

        <SaveBar state={state} pending={pending} />
      </form>
      <TestSendPanel templates={{ smsTemplate: sms, emailSubject: subject, emailBody: body }} ownerEmail={ownerEmail} />
    </div>
  );
}

function TestSendPanel({ templates, ownerEmail }: { templates: { smsTemplate: string; emailSubject: string; emailBody: string }; ownerEmail: string }) {
  const [state, action, pending] = useActionState<TestSendState, FormData>(sendTestAction, null);
  const [channel, setChannel] = useState<"email" | "sms">("email");
  const [email, setEmail] = useState(ownerEmail);
  const [phone, setPhone] = useState("");

  return (
    <form action={action} className="space-y-3 rounded-md border border-neutral-200 bg-neutral-50 p-4">
      <div>
        <h3 className="text-sm font-medium">Send a test</h3>
        <p className={hint}>Sends the texts above to you, even if you haven&apos;t saved them yet. Tests don&apos;t show up in your stats.</p>
      </div>
      <input type="hidden" name="smsTemplate" value={templates.smsTemplate} />
      <input type="hidden" name="emailSubject" value={templates.emailSubject} />
      <input type="hidden" name="emailBody" value={templates.emailBody} />

      <div className="flex gap-4 text-sm" role="radiogroup" aria-label="Test channel">
        {(
          [
            ["email", "Email"],
            ["sms", "Text message"],
          ] as const
        ).map(([value, text]) => (
          <label key={value} className="flex items-center gap-2">
            <input type="radio" name="channel" value={value} checked={channel === value} onChange={() => setChannel(value)} />
            {text}
          </label>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {channel === "email" ? (
          <input
            name="to"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-label="Send test email to"
            className={`${input} min-w-0 flex-1`}
          />
        ) : (
          <input
            name="to"
            type="tel"
            inputMode="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Your mobile number"
            aria-label="Send test text to"
            className={`${input} min-w-0 flex-1`}
          />
        )}
        <button
          disabled={pending}
          className="rounded-md border border-neutral-300 bg-surface px-4 py-2 text-sm font-medium hover:bg-neutral-100 disabled:opacity-50"
        >
          {pending ? "Sending…" : "Send test"}
        </button>
      </div>

      <p aria-live="polite" className="text-sm">
        {!pending && state?.ok && <span className="text-emerald-700">✓ {state.message}</span>}
        {!pending && state?.error && <span className="text-red-700">{state.error}</span>}
      </p>
    </form>
  );
}
