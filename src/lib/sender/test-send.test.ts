import { describe, expect, it } from "vitest";
import { LogProvider } from "./providers";
import { businessIdFromTestToken, explainProviderError, sendTestMessage, testToken } from "./test-send";
import type { EmailMessage, SmsMessage } from "./types";

const base = {
  business: { id: "biz123", name: "Joe's Plumbing" },
  templates: { smsTemplate: "Yo {first_name}! {link}", emailSubject: "Hey {first_name}", emailBody: null },
  recipientName: "Ann Owner",
  appUrl: "https://app.test",
};

describe("sendTestMessage", () => {
  it("sends the unsaved SMS text with an untracked test link", async () => {
    const log = new LogProvider(() => {});
    const r = await sendTestMessage({ ...base, channel: "sms", to: "+12125550142", sms: log, email: null });
    expect(r).toEqual({ ok: true, message: "Test text sent to +12125550142." });
    expect((log.sent[0] as SmsMessage).body).toBe("Yo Ann! https://app.test/r/test_biz123 Reply STOP to opt out.");
  });

  it("marks test emails in the subject", async () => {
    const log = new LogProvider(() => {});
    await sendTestMessage({ ...base, channel: "email", to: "ann@x.com", sms: null, email: log });
    expect((log.sent[0] as EmailMessage).subject).toBe("[Test] Hey Ann");
  });

  it("explains missing providers and provider errors", async () => {
    expect(await sendTestMessage({ ...base, channel: "sms", to: "+1", sms: null, email: null })).toMatchObject({ ok: false, error: expect.stringMatching(/aren't set up/) });
    const failing = { sendSms: async () => ({ ok: false as const, permanent: true, error: "Twilio 400 / 21608: unverified" }) };
    const r = await sendTestMessage({ ...base, channel: "sms", to: "+1", sms: failing, email: null });
    expect(r).toMatchObject({ ok: false, error: expect.stringMatching(/trial account/) });
  });
});

describe("test tokens", () => {
  it("round-trips the business id", () => {
    expect(businessIdFromTestToken(testToken("abc"))).toBe("abc");
    expect(businessIdFromTestToken("Xb3kP9qLm2Zt")).toBeNull();
    expect(businessIdFromTestToken("test_")).toBeNull();
  });
  it("passes unknown errors through", () => {
    expect(explainProviderError("Twilio 500: boom")).toBe("Sending failed: Twilio 500: boom");
  });
});
