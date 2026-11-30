import { getCurrentBusiness } from "@/lib/auth/current-business";
import { appUrl, requireUser } from "@/lib/auth/session";
import { countryOptions, timezoneOptions } from "@/lib/business/validation";
import { DEFAULT_EMAIL_BODY, DEFAULT_EMAIL_SUBJECT, DEFAULT_SMS_TEMPLATE } from "@/lib/sender/templates";
import { MessagesForm, ProfileForm, SendingForm } from "./settings-forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings · Review Requests" };

function Section({ id, title, description, children }: { id: string; title: string; description: string; children: React.ReactNode }) {
  return (
    <section id={id} className="grid gap-4 border-t border-zinc-200 pt-8 md:grid-cols-[14rem_minmax(0,1fr)]">
      <div>
        <h2 className="font-medium">{title}</h2>
        <p className="mt-1 text-sm text-zinc-600">{description}</p>
      </div>
      <div className="rounded-lg border border-zinc-200 bg-white p-5">{children}</div>
    </section>
  );
}

export default async function SettingsPage() {
  const { business: b } = await getCurrentBusiness();
  const user = await requireUser();
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">Settings</h1>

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
      </Section>
    </div>
  );
}
