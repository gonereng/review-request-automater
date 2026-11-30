import { LogProvider, ResendEmail, TwilioSms } from "./providers";
import { DEFAULT_SENDER_CONFIG } from "./run";
import type { EmailProvider, SenderConfig, SmsProvider } from "./types";

type Env = Record<string, string | undefined>;

/**
 * Builds providers from environment variables.
 *   SENDER_MODE=log  → print messages instead of sending (local dev)
 * A channel whose credentials are missing is treated as disabled: those requests fall back to the
 * other channel or are skipped, instead of failing.
 */
export function sendersFromEnv(env: Env, log: (m: string) => void = console.log) {
  const appUrl = env.PUBLIC_APP_URL;
  if (!appUrl) throw new Error("PUBLIC_APP_URL is required (base URL for review links)");
  const config: SenderConfig = { ...DEFAULT_SENDER_CONFIG, appUrl };

  if (env.SENDER_MODE === "log") {
    const p = new LogProvider(log);
    return { sms: p as SmsProvider, email: p as EmailProvider, config, billingMode: env.BILLING_MODE };
  }

  const sms =
    env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN
      ? new TwilioSms({
          accountSid: env.TWILIO_ACCOUNT_SID,
          authToken: env.TWILIO_AUTH_TOKEN,
          messagingServiceSid: env.TWILIO_MESSAGING_SERVICE_SID,
          fromNumber: env.TWILIO_FROM_NUMBER,
        })
      : null;
  const email =
    env.RESEND_API_KEY && env.EMAIL_FROM_ADDRESS
      ? new ResendEmail({ apiKey: env.RESEND_API_KEY, fromAddress: env.EMAIL_FROM_ADDRESS, replyTo: env.EMAIL_REPLY_TO })
      : null;
  if (!sms) log("SMS disabled: TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN not set.");
  if (!email) log("Email disabled: RESEND_API_KEY / EMAIL_FROM_ADDRESS not set.");
  return { sms, email, config, billingMode: env.BILLING_MODE };
}
