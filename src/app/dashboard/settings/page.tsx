import { getCurrentBusiness } from "@/lib/auth/current-business";
import { appUrl, requireUser } from "@/lib/auth/session";
import { countryOptions, timezoneOptions } from "@/lib/business/validation";
import { DEFAULT_EMAIL_BODY, DEFAULT_EMAIL_SUBJECT, DEFAULT_SMS_TEMPLATE } from "@/lib/sender/templates";
import { ThemeSelect } from "@/app/_theme/theme-controls";
import { hasLiveSubscription } from "@/lib/billing/stripe";
import { DangerZone } from "./danger-zone";
import { MessagesForm, ProfileForm, SendingForm } from "./settings-forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings · Review Requests" };

function Section({ id, title, description, children }: { id: string; title: string; description: string; children: React.ReactNode }) {
  return (
    <section id={id} className="grid gap-4 border-t border-neutral-200 pt-8 md:grid-cols-[14rem_minmax(0,1fr)]">
      <div>
        <h2 className="font-medium">{title}</h2>
        <p className="mt-1 text-sm text-neutral-600">{description}</p>
      </div>
      <div className="rounded-md border border-line bg-surface p-5">{children}</div>
    </section>
  );
}

export default async function SettingsPage() {
  const { business: b } = await getCurrentBusiness();
  const user = await requireUser();
  return (
    <div className="space-y-8">
      <h1 className="text-2xl">Settings</h1>

      <Section id="business" title="Business" description="Shown to customers, and used to read phone numbers and dates.">
        <ProfileForm
          initial={{ name: b.name, googleReviewUrl: b.googleReviewUrl, country: b.country, timezone: b.timezone }}
          countries={countryOptions()}
          timezones={timezoneOptions()}
        />
      </Section>

      <Section id="sending" title="When to ask" description="Timing and channels for new review requests.">
        <SendingForm
          initial={{
            delayHours: b.delayHours,
            sendWindowStart: b.sendWindowStart,
            sendWindowEnd: b.sendWindowEnd,
            cooldownDays: b.cooldownDays,
            smsEnabled: b.smsEnabled,
            emailEnabled: b.emailEnabled,
          }}
          timezone={b.timezone}
        />
      </Section>

      <Section id="messages" title="Messages" description="What your customers receive. Keep it short and personal.">
        <MessagesForm
          initial={{
            smsTemplate: b.smsTemplate || DEFAULT_SMS_TEMPLATE,
            emailSubject: b.emailSubject || DEFAULT_EMAIL_SUBJECT,
            emailBody: b.emailBody || DEFAULT_EMAIL_BODY,
          }}
          businessName={b.name}
          appUrl={appUrl()}
          ownerEmail={user.email}
        />
        <p className="mt-3 text-sm text-neutral-600">
          Need ideas?{" "}
          <a href="/templates/review-request" target="_blank" className="font-medium text-primary underline underline-offset-2">
            Browse review request templates
          </a>{" "}
          for texts and emails. They use the same placeholders and can be pasted in as they are.
        </p>
      </Section>

      <Section id="appearance" title="Appearance" description="Saved in this browser. System follows your device's light or dark setting.">
        <ThemeSelect />
      </Section>

      <section id="danger-zone" className="grid gap-4 border-t border-line pt-8 md:grid-cols-[14rem_minmax(0,1fr)]">
        <div>
          <h2 className="font-medium text-red-700">Danger zone</h2>
          <p className="mt-1 text-sm text-neutral-600">Irreversible actions for your account.</p>
        </div>
        <div className="rounded-lg border border-danger/40 bg-surface p-5">
          <DangerZone businessName={b.name} hasSubscription={hasLiveSubscription(b)} />
        </div>
      </section>
    </div>
  );
}
