import type { Business, Channel } from "@/lib/intake/types";
import { emailContent, smsBody } from "./templates";
import type { EmailProvider, SendOutcome, SmsProvider } from "./types";

/** Test links look like /r/test_<businessId>: they redirect to the review page without tracking. */
export const TEST_TOKEN_PREFIX = "test_";
export const testToken = (businessId: string) => `${TEST_TOKEN_PREFIX}${businessId}`;
export const businessIdFromTestToken = (token: string) =>
  token.startsWith(TEST_TOKEN_PREFIX) ? token.slice(TEST_TOKEN_PREFIX.length) || null : null;

export type TestSendResult = { ok: true; message: string } | { ok: false; error: string };

/** Owner-friendly explanations for errors people hit while setting up. */
export function explainProviderError(error: string): string {
  if (/\b21608\b/.test(error)) return "Your Twilio trial account can only text phone numbers you've verified in Twilio. Verify this number there, or upgrade the account.";
  if (/\b21211\b|\b21614\b/.test(error)) return "That doesn't look like a mobile number that can receive texts.";
  if (/\b21408\b/.test(error)) return "Your Twilio account isn't allowed to text this country. Enable it under Messaging → Geo permissions in Twilio.";
  if (/\b21610\b/.test(error)) return "This number replied STOP earlier, so carriers block texts to it. Reply START from that phone to allow texts again.";
  if (/\b30034\b/.test(error)) return "Carriers blocked the text because the sending number isn't registered for A2P 10DLC yet.";
  if (/Twilio 401|Twilio 403/.test(error)) return "Twilio rejected the credentials. Check TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN.";
  if (/Resend 403|Resend 401/.test(error)) return "Resend rejected the request. Check RESEND_API_KEY and that the sending domain is verified in Resend.";
  if (/Resend 422/.test(error)) return `Resend couldn't send this email: ${error.replace(/^Resend 422( \/ \w+)?: /, "")}`;
  return `Sending failed: ${error}`;
}

/**
 * Sends one message with the given (possibly unsaved) texts through the real providers.
 * Nothing is stored: tests don't appear in the dashboard or stats.
 */
export async function sendTestMessage(opts: {
  business: Pick<Business, "id" | "name">;
  templates: { smsTemplate: string | null; emailSubject: string | null; emailBody: string | null };
  channel: Channel;
  to: string;
  recipientName: string;
  appUrl: string;
  sms: SmsProvider | null;
  email: EmailProvider | null;
}): Promise<TestSendResult> {
  const business = { name: opts.business.name, ...opts.templates };
  const req = { customerName: opts.recipientName, linkToken: testToken(opts.business.id) };
  const idempotencyKey = `test-${opts.business.id}-${Date.now()}`;

  let outcome: SendOutcome;
  if (opts.channel === "sms") {
    if (!opts.sms) return { ok: false, error: "Text messages aren't set up on this server yet (Twilio credentials are missing)." };
    outcome = await opts.sms.sendSms({ to: opts.to, body: smsBody(business, req, opts.appUrl), idempotencyKey });
  } else {
    if (!opts.email) return { ok: false, error: "Email isn't set up on this server yet (Resend credentials are missing)." };
    const content = emailContent(business, req, opts.appUrl);
    outcome = await opts.email.sendEmail({
      to: opts.to,
      fromName: opts.business.name,
      idempotencyKey,
      ...content,
      subject: `[Test] ${content.subject}`,
    });
  }

  if (!outcome.ok) return { ok: false, error: explainProviderError(outcome.error) };
  return { ok: true, message: opts.channel === "sms" ? `Test text sent to ${opts.to}.` : `Test email sent to ${opts.to}. Check your spam folder if it doesn't arrive.` };
}
