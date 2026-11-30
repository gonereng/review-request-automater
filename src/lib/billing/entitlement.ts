import { DateTime } from "luxon";
import { PLANS, TRIAL, type PlanId } from "./plans";

export interface BillingFields {
  createdAt?: Date | null;
  trialEndsAt?: Date | null;
  plan?: PlanId | null;
  /** Stripe subscription status, mirrored by the webhook. */
  subscriptionStatus?: string | null;
  currentPeriodEnd?: Date | null;
  cancelAtPeriodEnd?: boolean | null;
}

export type EntitlementKind = "trial" | "active" | "past_due" | "trial_expired" | "inactive" | "unlimited";

export interface Entitlement {
  kind: EntitlementKind;
  canSend: boolean;
  plan: PlanId | null;
  /** Max sent requests in the usage period. */
  limit: number;
  /** Count sent requests from here (trial: since signup; paid: start of the calendar month). */
  usageSince: Date;
  trialEndsAt: Date | null;
}

/** Stripe statuses that mean "paid up". */
const PAID = new Set(["active", "trialing"]);
/** Payment failed, Stripe is retrying: keep sending for now, but nag. */
const GRACE = new Set(["past_due"]);

export function trialEnd(b: BillingFields): Date | null {
  if (b.trialEndsAt) return b.trialEndsAt;
  // Businesses created before billing existed: trial counts from signup.
  return b.createdAt ? new Date(b.createdAt.getTime() + TRIAL.days * 86_400_000) : null;
}

/**
 * What a business may do right now. Pure: the sender, the dashboard banner and the billing page
 * all use this, so they always agree.
 */
export function getEntitlement(b: BillingFields, opts: { now: Date; timezone: string; billingMode?: string }): Entitlement {
  const monthStart = DateTime.fromJSDate(opts.now).setZone(opts.timezone).startOf("month").toJSDate();
  const tEnd = trialEnd(b);

  if (opts.billingMode === "off") {
    return { kind: "unlimited", canSend: true, plan: b.plan ?? null, limit: Number.POSITIVE_INFINITY, usageSince: monthStart, trialEndsAt: null };
  }

  const status = b.subscriptionStatus ?? "";
  if (b.plan && (PAID.has(status) || GRACE.has(status))) {
    return {
      kind: GRACE.has(status) ? "past_due" : "active",
      canSend: true,
      plan: b.plan,
      limit: PLANS[b.plan].monthlyRequests,
      usageSince: monthStart,
      trialEndsAt: null,
    };
  }

  if (tEnd && opts.now < tEnd) {
    return { kind: "trial", canSend: true, plan: null, limit: TRIAL.requests, usageSince: b.createdAt ?? new Date(0), trialEndsAt: tEnd };
  }

  return { kind: b.plan ? "inactive" : "trial_expired", canSend: false, plan: b.plan ?? null, limit: 0, usageSince: monthStart, trialEndsAt: tEnd };
}
