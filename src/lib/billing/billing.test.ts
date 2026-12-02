import { describe, expect, it } from "vitest";
import { getEntitlement } from "./entitlement";
import { planForPriceId, priceIdForPlan } from "./plans";

const now = new Date("2026-06-20T16:00:00Z");
const opts = { now, timezone: "America/New_York" };
const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000);

describe("getEntitlement", () => {
  it("gives new businesses a 14-day, 50-request trial counted from signup", () => {
    const e = getEntitlement({ createdAt: daysAgo(3), trialEndsAt: new Date("2026-06-28T16:00:00Z") }, opts);
    expect(e).toMatchObject({ kind: "trial", canSend: true, limit: 50 });
    expect(e.usageSince).toEqual(daysAgo(3));
  });

  it("derives the trial end for businesses created before billing", () => {
    expect(getEntitlement({ createdAt: daysAgo(10) }, opts).kind).toBe("trial");
    expect(getEntitlement({ createdAt: daysAgo(15) }, opts)).toMatchObject({ kind: "trial_expired", canSend: false });
  });

  it("uses the plan's monthly limit from the start of the local month", () => {
    const e = getEntitlement({ createdAt: daysAgo(40), plan: "starter", subscriptionStatus: "active" }, opts);
    expect(e).toMatchObject({ kind: "active", canSend: true, limit: 150, plan: "starter" });
    expect(e.usageSince.toISOString()).toBe("2026-06-01T04:00:00.000Z");
  });

  it("keeps sending during payment retries, stops when canceled", () => {
    expect(getEntitlement({ createdAt: daysAgo(40), plan: "pro", subscriptionStatus: "past_due" }, opts)).toMatchObject({ kind: "past_due", canSend: true, limit: 600 });
    expect(getEntitlement({ createdAt: daysAgo(40), plan: "pro", subscriptionStatus: "canceled" }, opts)).toMatchObject({ kind: "inactive", canSend: false });
    expect(getEntitlement({ createdAt: daysAgo(40), plan: "pro", subscriptionStatus: "unpaid" }, opts).canSend).toBe(false);
  });

  it("falls back to a running trial if a subscription was canceled early", () => {
    expect(getEntitlement({ createdAt: daysAgo(2), plan: "pro", subscriptionStatus: "canceled" }, opts).kind).toBe("trial");
  });

  it("can be switched off for development and self-hosting", () => {
    expect(getEntitlement({ createdAt: daysAgo(99) }, { ...opts, billingMode: "off" })).toMatchObject({ kind: "unlimited", canSend: true });
  });
});

describe("plans", () => {
  const env = { STRIPE_PRICE_STARTER: "price_s", STRIPE_PRICE_PRO: "price_p" };
  it("maps Stripe prices to plans", () => {
    expect(priceIdForPlan("pro", env)).toBe("price_p");
    expect(planForPriceId("price_s", env)).toBe("starter");
    expect(planForPriceId("price_other", env)).toBeNull();
  });
});

describe("subscriptionToBilling", () => {
  it("reads plan, status and period from the subscription items", async () => {
    const { subscriptionToBilling } = await import("./stripe");
    const sub = {
      id: "sub_1",
      customer: "cus_1",
      status: "active",
      cancel_at_period_end: false,
      cancel_at: null,
      metadata: { businessId: "biz_1" },
      items: { data: [{ price: { id: "price_p" }, current_period_end: 1_782_000_000 }] },
    } as never;
    expect(subscriptionToBilling(sub, { STRIPE_PRICE_STARTER: "price_s", STRIPE_PRICE_PRO: "price_p" })).toEqual({
      stripeSubscriptionId: "sub_1",
      stripeCustomerId: "cus_1",
      plan: "pro",
      subscriptionStatus: "active",
      currentPeriodEnd: new Date(1_782_000_000_000),
      cancelAtPeriodEnd: false,
    });
  });
});

describe("billingBanner", () => {
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const status = (kind: string, used: number, limit: number | null, extra = {}) =>
    ({ entitlement: { kind, canSend: true, plan: null, limit: limit ?? Infinity, usageSince: new Date("2026-06-01T04:00:00Z"), trialEndsAt: null, ...extra }, used, limit }) as never;

  it("stays quiet early in the trial and warns near its end", async () => {
    const { billingBanner } = await import("./status");
    expect(billingBanner(status("trial", 5, 50, { trialEndsAt: new Date("2026-06-30T16:00:00Z") }), now, fmt)).toBeNull();
    expect(billingBanner(status("trial", 5, 50, { trialEndsAt: new Date("2026-06-22T16:00:00Z") }), now, fmt)).toMatchObject({ tone: "warn", text: expect.stringContaining("2 days left") });
    expect(billingBanner(status("trial", 50, 50, { trialEndsAt: new Date("2026-06-30T16:00:00Z") }), now, fmt)?.tone).toBe("danger");
  });

  it("warns at 80% of the monthly limit and blocks at 100%", async () => {
    const { billingBanner } = await import("./status");
    expect(billingBanner(status("active", 100, 150), now, fmt)).toBeNull();
    expect(billingBanner(status("active", 120, 150), now, fmt)?.tone).toBe("warn");
    expect(billingBanner(status("active", 150, 150), now, fmt)?.text).toContain("until 2026-07-01");
    expect(billingBanner(status("past_due", 0, 150), now, fmt)?.cta).toBe("Update payment");
    expect(billingBanner(status("unlimited", 999, null), now, fmt)).toBeNull();
  });
});

describe("trialSummary", () => {
  const trialStatus = (endsAt: string, used: number) =>
    ({
      entitlement: { kind: "trial", canSend: true, plan: null, limit: 50, usageSince: daysAgo(5), trialEndsAt: new Date(endsAt) },
      used,
      limit: 50,
    }) as never;

  it("gives the end date and whole days left", async () => {
    const { trialSummary } = await import("./status");
    expect(trialSummary(trialStatus("2026-06-29T16:00:00Z", 12), now)).toEqual({
      endsAt: new Date("2026-06-29T16:00:00Z"),
      daysLeft: 9,
      used: 12,
      limit: 50,
      endingSoon: false,
    });
    expect(trialSummary(trialStatus("2026-06-20T20:00:00Z", 0), now)).toMatchObject({ daysLeft: 1, endingSoon: true });
    expect(trialSummary(trialStatus("2026-06-29T16:00:00Z", 41), now)?.endingSoon).toBe(true);
  });

  it("is null outside the trial", async () => {
    const { trialSummary } = await import("./status");
    const active = { entitlement: { kind: "active", canSend: true, plan: "pro", limit: 600, usageSince: now, trialEndsAt: null }, used: 3, limit: 600 } as never;
    expect(trialSummary(active, now)).toBeNull();
  });
});
