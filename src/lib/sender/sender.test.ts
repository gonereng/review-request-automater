import { describe, expect, it, vi } from "vitest";
import type { Business, ReviewRequest } from "@/lib/intake/types";
import { MemorySenderStore } from "./memory-store";
import { LogProvider, ResendEmail, TwilioSms } from "./providers";
import { DEFAULT_SENDER_CONFIG, sendDueRequests } from "./run";
import { emailContent, smsBody, smsSegments } from "./templates";
import type { SendOutcome, SmsProvider } from "./types";

const business: Business = {
  id: "biz_1",
  name: "Joe's Plumbing",
  googleReviewUrl: "https://g.page/r/example/review",
  timezone: "America/New_York",
  country: "US",
  delayHours: 24,
  sendWindowStart: 9,
  sendWindowEnd: 20,
  cooldownDays: 90,
  smsEnabled: true,
  emailEnabled: true,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  plan: "starter",
  subscriptionStatus: "active",
};

// 14:00 in New York
const now = new Date("2026-06-11T18:00:00Z");
const config = { ...DEFAULT_SENDER_CONFIG, appUrl: "https://app.test" };

let seq = 0;
function req(overrides: Partial<ReviewRequest> = {}): ReviewRequest {
  seq++;
  return {
    id: `req_${seq}`,
    businessId: "biz_1",
    source: "manual",
    externalId: null,
    dedupeKey: `k${seq}`,
    customerName: "Ann Lee",
    phone: "+12125550142",
    email: "ann@example.com",
    smsConsent: true,
    channel: "sms",
    completedAt: new Date("2026-06-10T18:00:00Z"),
    sendAt: new Date("2026-06-11T17:59:00Z"),
    status: "pending",
    skipReason: null,
    staffName: null,
    serviceType: null,
    linkToken: `tok${seq}`,
    attempts: 0,
    sentAt: null,
    clickedAt: null,
    providerMessageId: null,
    error: null,
    createdAt: new Date("2026-06-10T18:00:00Z"),
    ...overrides,
  };
}

const setup = (requests: ReviewRequest[], sms: SmsProvider | null = new LogProvider(() => {})) => {
  const store = new MemorySenderStore(requests, [business], () => now);
  const email = new LogProvider(() => {});
  return { store, email, run: () => sendDueRequests({ store, sms, email, config, now: () => now }) };
};

const failingSms = (outcome: SendOutcome): SmsProvider => ({ sendSms: async () => outcome });

describe("sendDueRequests", () => {
  it("sends due SMS and email, and leaves future ones alone", async () => {
    const a = req();
    const b = req({ channel: "email", smsConsent: false });
    const later = req({ sendAt: new Date("2026-06-12T18:00:00Z") });
    const { store, run } = setup([a, b, later]);
    const summary = await run();
    expect(summary).toMatchObject({ sent: 2, failed: 0 });
    expect(store.requests.map((r) => r.status)).toEqual(["sent", "sent", "pending"]);
    expect(a.sentAt).toEqual(now);
    expect(b.channel).toBe("email");
  });

  it("defers to the morning when the run is late at night", async () => {
    const lateNight = new Date("2026-06-12T03:00:00Z"); // 23:00 New York
    const r = req();
    const store = new MemorySenderStore([r], [business]);
    const sms = new LogProvider(() => {});
    const summary = await sendDueRequests({ store, sms, email: null, config, now: () => lateNight });
    expect(summary.deferred).toBe(1);
    expect(sms.sent).toHaveLength(0);
    expect(r.sendAt?.toISOString()).toBe("2026-06-12T13:00:00.000Z");
  });

  it("retries transient errors with backoff, then gives up", async () => {
    const r = req();
    const { store, run } = setup([r], failingSms({ ok: false, permanent: false, error: "Twilio 503" }));
    await run();
    expect(r).toMatchObject({ status: "pending", attempts: 1, error: "Twilio 503" });
    expect(r.sendAt?.getTime()).toBe(now.getTime() + 5 * 60_000);

    r.attempts = config.maxAttempts - 1;
    r.sendAt = now;
    await run();
    expect(r.status).toBe("failed");
    expect(store.locks.size).toBe(0);
  });

  it("records opt-outs reported by the provider", async () => {
    const r = req();
    const { store, run } = setup([r], failingSms({ ok: false, permanent: true, optOut: true, error: "21610" }));
    await run();
    expect(r.status).toBe("failed");
    expect(store.optOuts.has("biz_1|+12125550142")).toBe(true);
  });

  it("switches to email when the number opted out after scheduling", async () => {
    const r = req();
    const { store, email, run } = setup([r]);
    store.optOuts.add("biz_1|+12125550142");
    await run();
    expect(r).toMatchObject({ status: "sent", channel: "email" });
    expect(email.sent).toHaveLength(1);
  });

  it("uses email when SMS isn't configured, and skips when nothing is usable", async () => {
    const both = req();
    const phoneOnly = req({ email: null });
    const { run } = setup([both, phoneOnly], null);
    await run();
    expect(both).toMatchObject({ status: "sent", channel: "email" });
    expect(phoneOnly).toMatchObject({ status: "skipped", skipReason: "no_channel" });
  });

  it("never resends messages stuck in 'sending'", async () => {
    const stuck = req({ status: "sending" });
    const { store, run } = setup([stuck]);
    store.updatedAt.set(stuck.id, new Date(now.getTime() - 60 * 60_000));
    const summary = await run();
    expect(summary.recoveredStuck).toBe(1);
    expect(stuck.status).toBe("failed");
  });

  it("does nothing while another run holds the lock", async () => {
    const r = req();
    const { store, run } = setup([r]);
    await store.acquireLock("send-due", 60_000, now);
    expect((await run()).locked).toBe(true);
    expect(r.status).toBe("pending");
  });
});

describe("removed requests", () => {
  it("never sends a request removed after the run picked it up", async () => {
    const kept = req();
    const removed = req();
    const store = new MemorySenderStore([kept, removed], [business], () => now);
    // Simulate the owner removing it right after listDue() returned it.
    const listDue = store.listDue.bind(store);
    store.listDue = async (...args) => {
      const due = await listDue(...args);
      store.requests = store.requests.filter((r) => r.id !== removed.id);
      return due;
    };
    const sms = new LogProvider(() => {});
    const summary = await sendDueRequests({ store, sms, email: null, config, now: () => now });
    expect(sms.sent).toHaveLength(1);
    expect(summary).toMatchObject({ sent: 1, skipped: 1 });
  });
});

describe("plan limits", () => {
  it("skips everything when the subscription is inactive", async () => {
    const r = req();
    const store = new MemorySenderStore([r], [{ ...business, subscriptionStatus: "canceled" }]);
    const sms = new LogProvider(() => {});
    await sendDueRequests({ store, sms, email: null, config, now: () => now });
    expect(r).toMatchObject({ status: "skipped", skipReason: "subscription_inactive" });
    expect(sms.sent).toHaveLength(0);
  });

  it("stops at the monthly limit, counting what was already sent this month", async () => {
    const alreadySent = Array.from({ length: 148 }, () => req({ status: "sent", sentAt: new Date("2026-06-05T15:00:00Z") }));
    const lastMonth = Array.from({ length: 20 }, () => req({ status: "sent", sentAt: new Date("2026-05-20T15:00:00Z") }));
    const due = [req(), req(), req()];
    const store = new MemorySenderStore([...alreadySent, ...lastMonth, ...due], [business]);
    const summary = await sendDueRequests({ store, sms: new LogProvider(() => {}), email: null, config, now: () => now });
    expect(summary).toMatchObject({ sent: 2, skipped: 1 });
    expect(due.map((r) => r.skipReason)).toEqual([null, null, "plan_limit"]);
  });

  it("ignores limits when billing is off", async () => {
    const r = req();
    const store = new MemorySenderStore([r], [{ ...business, plan: null, subscriptionStatus: null }]);
    await sendDueRequests({ store, sms: new LogProvider(() => {}), email: null, config, now: () => now, billingMode: "off" });
    expect(r.status).toBe("sent");
  });
});

describe("templates", () => {
  it("keeps the default SMS in one segment for a typical name and link", () => {
    const body = smsBody(business, req({ customerName: "Christopher Lee", linkToken: "Xb3kP9qLm2Zt" }), "https://reviews.example.com");
    expect(smsSegments(body).segments).toBe(1);
  });
  it("builds a short SMS with tracked link and STOP notice", () => {
    const body = smsBody(business, req({ linkToken: "abc" }), "https://app.test/");
    expect(body).toBe(
      "Hi Ann, thanks for choosing Joe's Plumbing! Would you leave us a Google review? https://app.test/r/abc Reply STOP to opt out.",
    );
  });
  it("falls back to a neutral greeting and escapes HTML", () => {
    const c = emailContent({ ...business, name: "A&B <Co>" }, req({ customerName: "Dr. Smith", linkToken: "t" }), "https://app.test");
    expect(c.subject).toBe("How did we do?");
    expect(c.html).toContain("A&amp;B &lt;Co&gt;");
    expect(c.headers["List-Unsubscribe"]).toBe("<https://app.test/api/unsubscribe/t>");
  });
});

describe("providers", () => {
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

  it("maps Twilio responses", async () => {
    const f = vi.fn();
    const twilio = new TwilioSms({ accountSid: "AC1", authToken: "t", messagingServiceSid: "MG1" }, f);
    const msg = { to: "+1", body: "hi", idempotencyKey: "r" };

    f.mockResolvedValueOnce(json(201, { sid: "SM1" }));
    expect(await twilio.sendSms(msg)).toEqual({ ok: true, providerMessageId: "SM1" });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe("https://api.twilio.com/2010-04-01/Accounts/AC1/Messages.json");
    expect(String(init.body)).toContain("MessagingServiceSid=MG1");

    f.mockResolvedValueOnce(json(400, { code: 21610, message: "unsubscribed" }));
    expect(await twilio.sendSms(msg)).toMatchObject({ ok: false, permanent: true, optOut: true });
    f.mockResolvedValueOnce(json(400, { code: 21211, message: "invalid To" }));
    expect(await twilio.sendSms(msg)).toMatchObject({ ok: false, permanent: true });
    f.mockResolvedValueOnce(json(503, {}));
    expect(await twilio.sendSms(msg)).toMatchObject({ ok: false, permanent: false });
    f.mockRejectedValueOnce(new Error("ECONNRESET"));
    expect(await twilio.sendSms(msg)).toMatchObject({ ok: false, permanent: false });
  });

  it("maps Resend responses and sends an idempotency key", async () => {
    const f = vi.fn();
    const resend = new ResendEmail({ apiKey: "re_x", fromAddress: "reviews@mail.test" }, f);
    const msg = { to: "a@x.com", fromName: 'Joe "The" Plumber', subject: "s", html: "h", text: "t", headers: {}, idempotencyKey: "req_1" };

    f.mockResolvedValueOnce(json(200, { id: "em_1" }));
    expect(await resend.sendEmail(msg)).toEqual({ ok: true, providerMessageId: "em_1" });
    const init = f.mock.calls[0][1];
    expect(init.headers["Idempotency-Key"]).toBe("req_1");
    expect(JSON.parse(init.body).from).toBe('"Joe The Plumber" <reviews@mail.test>');

    f.mockResolvedValueOnce(json(422, { name: "validation_error", message: "bad to" }));
    expect(await resend.sendEmail(msg)).toMatchObject({ ok: false, permanent: true });
    f.mockResolvedValueOnce(json(429, {}));
    expect(await resend.sendEmail(msg)).toMatchObject({ ok: false, permanent: false });
  });
});
