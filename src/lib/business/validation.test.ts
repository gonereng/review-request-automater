import { describe, expect, it } from "vitest";
import { DEFAULT_SMS_TEMPLATE } from "@/lib/sender/templates";
import { parseMessages, sendingSchema } from "./validation";

const sending = { delayHours: "24", sendWindowStart: "9", sendWindowEnd: "20", cooldownDays: "90", smsEnabled: true, emailEnabled: false };

describe("sendingSchema", () => {
  it("accepts sane values and coerces numbers", () => {
    expect(sendingSchema.parse(sending)).toMatchObject({ delayHours: 24, sendWindowEnd: 20 });
  });
  it("rejects bad windows and no channels", () => {
    expect(sendingSchema.safeParse({ ...sending, sendWindowStart: "20", sendWindowEnd: "9" }).success).toBe(false);
    expect(sendingSchema.safeParse({ ...sending, smsEnabled: false }).error?.issues[0].message).toMatch(/at least one channel/);
  });
});

describe("parseMessages", () => {
  const base = { smsTemplate: DEFAULT_SMS_TEMPLATE, emailSubject: "Hi {first_name}", emailBody: "Thanks!" };
  it("stores defaults as null", () => {
    const r = parseMessages(base);
    expect(r.ok && r.data).toEqual({ smsTemplate: null, emailSubject: "Hi {first_name}", emailBody: "Thanks!" });
  });
  it("collects readable errors", () => {
    const r = parseMessages({ smsTemplate: "Hi {nme}", emailSubject: "See {link}", emailBody: "" });
    expect(!r.ok && r.errors).toEqual([
      "SMS text has unknown placeholder {nme}.",
      "SMS text must contain {link}.",
      "Email subject can't contain {link}.",
      "Email text can't be empty.",
    ]);
  });
});
