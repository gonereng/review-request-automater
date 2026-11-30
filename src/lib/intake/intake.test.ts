import { describe, expect, it } from "vitest";
import { ingestBatch, ingestEvent } from "./ingest";
import { parseCsv } from "./csv";
import { MemoryIntakeRepo } from "./memory-repo";
import { computeSendAt } from "./schedule";
import { parseCompletedAt } from "./normalize";
import type { Business } from "./types";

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
};

// 2026-06-10 14:00 New York (EDT, UTC-4)
const now = new Date("2026-06-10T18:00:00Z");
const repo = () => new MemoryIntakeRepo(() => now);

describe("ingestEvent", () => {
  it("schedules SMS 24h after completion when consent is given", async () => {
    const r = await ingestEvent(repo(), business, { customerName: "Ann", phone: "(212) 555-0142", smsConsent: true }, "manual", now);
    expect(r.status).toBe("scheduled");
    if (r.status !== "scheduled") return;
    expect(r.request.phone).toBe("+12125550142");
    expect(r.request.channel).toBe("sms");
    expect(r.request.sendAt?.toISOString()).toBe("2026-06-11T18:00:00.000Z");
  });

  it("falls back to email when there is no SMS consent", async () => {
    const r = await ingestEvent(repo(), business, { customerName: "Ann", phone: "2125550142", email: "Ann@Example.com" }, "manual", now);
    expect(r.status).toBe("scheduled");
    if (r.status === "scheduled") {
      expect(r.request.channel).toBe("email");
      expect(r.request.email).toBe("ann@example.com");
    }
  });

  it("skips phone-only contacts without consent", async () => {
    const r = await ingestEvent(repo(), business, { customerName: "Ann", phone: "2125550142" }, "manual", now);
    expect(r).toMatchObject({ status: "skipped", reason: "no_sms_consent" });
  });

  it("rejects invalid input with readable errors", async () => {
    const r = await ingestEvent(repo(), business, { customerName: "", phone: "123" }, "webhook", now);
    expect(r.status).toBe("invalid");
    const r2 = await ingestEvent(repo(), business, { customerName: "Bo", phone: "123" }, "webhook", now);
    expect(r2).toMatchObject({ status: "invalid", errors: [expect.stringContaining("phone")] });
    const r3 = await ingestEvent(repo(), business, { customerName: "Bo" }, "webhook", now);
    expect(r3).toMatchObject({ status: "invalid", errors: ["phone: phone or email is required"] });
  });

  it("deduplicates by externalId across sources", async () => {
    const rp = repo();
    const ev = { customerName: "Ann", email: "a@x.com", externalId: "INV-1" };
    expect((await ingestEvent(rp, business, ev, "webhook", now)).status).toBe("scheduled");
    expect((await ingestEvent(rp, business, ev, "csv", now)).status).toBe("duplicate");
  });

  it("applies the cooldown to repeat customers", async () => {
    const rp = repo();
    await ingestEvent(rp, business, { customerName: "Ann", email: "a@x.com", externalId: "1" }, "manual", now);
    const r = await ingestEvent(rp, business, { customerName: "Ann", email: "A@x.com", externalId: "2" }, "manual", now);
    expect(r).toMatchObject({ status: "skipped", reason: "asked_recently" });
  });

  it("skips services that are too old and rejects future ones", async () => {
    const old = await ingestEvent(repo(), business, { customerName: "A", email: "a@x.com", completedAt: "2026-01-01" }, "csv", now);
    expect(old).toMatchObject({ status: "skipped", reason: "too_old" });
    const future = await ingestEvent(repo(), business, { customerName: "A", email: "a@x.com", completedAt: "2026-07-01" }, "csv", now);
    expect(future.status).toBe("invalid");
  });
});

describe("computeSendAt", () => {
  it("holds evening sends until the next morning", () => {
    // completed 22:30 NY → due 22:30 next day → held to 09:00 the day after
    const sendAt = computeSendAt(new Date("2026-06-11T02:30:00Z"), business, now);
    expect(sendAt.toISOString()).toBe("2026-06-12T13:00:00.000Z");
  });
  it("never schedules in the past (back-filled CSV rows)", () => {
    const sendAt = computeSendAt(new Date("2026-06-01T15:00:00Z"), business, now);
    expect(sendAt.toISOString()).toBe(now.toISOString());
  });
});

describe("parseCompletedAt", () => {
  const opts = { timezone: "Europe/Berlin", country: "DE", now };
  it("reads day-first dates outside the US", () => {
    expect(parseCompletedAt("05.06.2026 14:30", opts)?.toISOString()).toBe("2026-06-05T12:30:00.000Z");
    expect(parseCompletedAt("05/06/2026", opts)?.toISOString()).toBe("2026-06-05T16:00:00.000Z");
  });
  it("reads month-first dates in the US", () => {
    expect(parseCompletedAt("6/5/2026 2:30 PM", { ...opts, timezone: "America/New_York", country: "US" })?.toISOString()).toBe(
      "2026-06-05T18:30:00.000Z",
    );
  });
  it("respects explicit offsets", () => {
    expect(parseCompletedAt("2026-06-05T10:00:00Z", opts)?.toISOString()).toBe("2026-06-05T10:00:00.000Z");
  });
});

describe("parseCsv", () => {
  it("maps common header names and feeds ingest", async () => {
    const csv = [
      "Customer Name,Mobile,E-Mail,Service Date,Invoice #,SMS Opt In",
      "Ann Lee,212-555-0142,,6/9/2026,INV-7,yes",
      "Bob Ray,,bob@x.com,6/9/2026,INV-8,",
      "Bad Row,,,,INV-9,",
      "Ann Lee,212-555-0142,,6/9/2026,INV-7,yes",
    ].join("\n");
    const parsed = parseCsv(csv);
    expect(parsed.fileErrors).toEqual([]);
    expect(parsed.unmappedHeaders).toEqual([]);
    const results = await ingestBatch(repo(), business, parsed.rows.map((r) => r.data), "csv", now);
    expect(results.map((r) => r.status)).toEqual(["scheduled", "scheduled", "invalid", "duplicate"]);
  });

  it("reports missing required columns", () => {
    expect(parseCsv("foo,bar\n1,2").fileErrors).toHaveLength(2);
  });
});

describe("opt-outs", () => {
  it("falls back to email when the phone opted out, and skips when everything did", async () => {
    const rp = repo();
    rp.optOuts.add("biz_1|+12125550142");
    const r = await ingestEvent(rp, business, { customerName: "A", phone: "2125550142", email: "a@x.com", smsConsent: true }, "manual", now);
    expect(r.status === "scheduled" && r.request.channel).toBe("email");
    const rp2 = repo();
    rp2.optOuts.add("biz_1|+12125550142");
    rp2.optOuts.add("biz_1|b@x.com");
    const r2 = await ingestEvent(rp2, business, { customerName: "B", phone: "2125550142", email: "b@x.com", smsConsent: true }, "manual", now);
    expect(r2).toMatchObject({ status: "skipped", reason: "opted_out" });
  });
});
