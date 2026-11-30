import type { EmailMessage, EmailProvider, SendOutcome, SmsMessage, SmsProvider } from "./types";

const transient = (error: string): SendOutcome => ({ ok: false, permanent: false, error });

// Twilio error codes: https://www.twilio.com/docs/api/errors
const TWILIO_OPT_OUT = new Set([21610]); // recipient replied STOP
// 21608: trial account → unverified number; 30034: unregistered A2P 10DLC sender.
const TWILIO_PERMANENT = new Set([21211, 21212, 21217, 21401, 21407, 21408, 21608, 21612, 21614, 21606, 21659, 30034]);

export class TwilioSms implements SmsProvider {
  constructor(
    private cfg: { accountSid: string; authToken: string; messagingServiceSid?: string; fromNumber?: string },
    private fetchImpl: typeof fetch = fetch,
  ) {
    if (!cfg.messagingServiceSid && !cfg.fromNumber) throw new Error("Twilio needs TWILIO_MESSAGING_SERVICE_SID or TWILIO_FROM_NUMBER");
  }

  async sendSms(msg: SmsMessage): Promise<SendOutcome> {
    const form = new URLSearchParams({ To: msg.to, Body: msg.body });
    if (this.cfg.messagingServiceSid) form.set("MessagingServiceSid", this.cfg.messagingServiceSid);
    else form.set("From", this.cfg.fromNumber!);

    let res: Response;
    try {
      res = await this.fetchImpl(`https://api.twilio.com/2010-04-01/Accounts/${this.cfg.accountSid}/Messages.json`, {
        method: "POST",
        headers: {
          Authorization: "Basic " + Buffer.from(`${this.cfg.accountSid}:${this.cfg.authToken}`).toString("base64"),
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form,
        signal: AbortSignal.timeout(15_000),
      });
    } catch (e) {
      return transient(`Twilio network error: ${(e as Error).message}`);
    }

    const body = (await res.json().catch(() => ({}))) as { sid?: string; code?: number; message?: string };
    if (res.ok && body.sid) return { ok: true, providerMessageId: body.sid };

    const error = `Twilio ${res.status}${body.code ? ` / ${body.code}` : ""}: ${body.message ?? "unknown error"}`;
    if (body.code && TWILIO_OPT_OUT.has(body.code)) return { ok: false, permanent: true, optOut: true, error };
    if (body.code && TWILIO_PERMANENT.has(body.code)) return { ok: false, permanent: true, error };
    if (res.status === 429 || res.status >= 500) return transient(error);
    // Auth/config errors (401, 403, other 4xx) affect every message — retry so they go out once fixed.
    return transient(error);
  }
}

export class ResendEmail implements EmailProvider {
  constructor(
    private cfg: { apiKey: string; fromAddress: string; replyTo?: string },
    private fetchImpl: typeof fetch = fetch,
  ) {}

  async sendEmail(msg: EmailMessage): Promise<SendOutcome> {
    // Display name is the business; strip characters that would break the From header.
    const fromName = msg.fromName.replace(/["<>\r\n]/g, "").slice(0, 70);
    let res: Response;
    try {
      res = await this.fetchImpl("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.cfg.apiKey}`,
          "Content-Type": "application/json",
          // Resend dedupes retries with the same key for 24h.
          "Idempotency-Key": msg.idempotencyKey,
        },
        body: JSON.stringify({
          from: `"${fromName}" <${this.cfg.fromAddress}>`,
          to: [msg.to],
          subject: msg.subject,
          html: msg.html,
          text: msg.text,
          headers: msg.headers,
          ...(this.cfg.replyTo ? { reply_to: this.cfg.replyTo } : {}),
        }),
        signal: AbortSignal.timeout(15_000),
      });
    } catch (e) {
      return transient(`Resend network error: ${(e as Error).message}`);
    }

    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string; name?: string };
    if (res.ok && body.id) return { ok: true, providerMessageId: body.id };
    const error = `Resend ${res.status}${body.name ? ` / ${body.name}` : ""}: ${body.message ?? "unknown error"}`;
    // 422 = invalid recipient/payload: retrying won't help. Everything else (429, 5xx, auth) may recover.
    return res.status === 422 ? { ok: false, permanent: true, error } : transient(error);
  }
}

/** Dev/test provider: prints messages instead of sending them. */
export class LogProvider implements SmsProvider, EmailProvider {
  sent: (SmsMessage | EmailMessage)[] = [];
  constructor(private log: (msg: string) => void = console.log) {}

  async sendSms(msg: SmsMessage): Promise<SendOutcome> {
    this.sent.push(msg);
    this.log(`[sms → ${msg.to}] ${msg.body}`);
    return { ok: true, providerMessageId: `log_sms_${this.sent.length}` };
  }

  async sendEmail(msg: EmailMessage): Promise<SendOutcome> {
    this.sent.push(msg);
    this.log(`[email → ${msg.to}] ${msg.subject}\n${msg.text}`);
    return { ok: true, providerMessageId: `log_email_${this.sent.length}` };
  }
}
