import { countSentSince } from "@/lib/appwrite/repo";
import type { BusinessScope } from "@/lib/appwrite/scope";
import type { Business } from "@/lib/intake/types";
import { getEntitlement, type Entitlement } from "./entitlement";

export interface BillingStatus {
  entitlement: Entitlement;
  used: number;
  /** null = unlimited */
  limit: number | null;
}

export async function getBillingStatus(scope: BusinessScope, business: Business, now = new Date()): Promise<BillingStatus> {
  const entitlement = getEntitlement(business, { now, timezone: business.timezone, billingMode: process.env.BILLING_MODE });
  const used = await countSentSince(scope, entitlement.usageSince);
  return { entitlement, used, limit: Number.isFinite(entitlement.limit) ? entitlement.limit : null };
}

export interface TrialSummary {
  endsAt: Date;
  /** Whole days left, rounded up; 0 on the last day. */
  daysLeft: number;
  used: number;
  limit: number;
  /** Last 3 days, or 80% of the trial requests used. */
  endingSoon: boolean;
}

/** Trial facts for the dashboard (null when the business isn't in its trial). Pure, for testing. */
export function trialSummary(s: BillingStatus, now: Date): TrialSummary | null {
  const e = s.entitlement;
  if (e.kind !== "trial" || !e.trialEndsAt || s.limit == null) return null;
  const daysLeft = Math.max(0, Math.ceil((e.trialEndsAt.getTime() - now.getTime()) / 86_400_000));
  return { endsAt: e.trialEndsAt, daysLeft, used: s.used, limit: s.limit, endingSoon: daysLeft <= 3 || s.used >= s.limit * 0.8 };
}

export type Banner = { tone: "warn" | "danger"; text: string; cta: string } | null;

/** The one message (if any) shown above every dashboard page. Pure, for testing. */
export function billingBanner(s: BillingStatus, now: Date, fmtDate: (d: Date) => string): Banner {
  const { entitlement: e, used, limit } = s;
  switch (e.kind) {
    case "unlimited":
      return null;
    case "trial_expired":
      return { tone: "danger", text: "Your free trial has ended, so review requests are paused.", cta: "Choose a plan" };
    case "inactive":
      return { tone: "danger", text: "Your subscription has ended, so review requests are paused.", cta: "Restart your plan" };
    case "past_due":
      return { tone: "danger", text: "Your last payment failed. Update your card to keep sending review requests.", cta: "Update payment" };
    case "trial": {
      const t = trialSummary(s, now);
      if (!t) return null;
      const daysLeft = t.daysLeft;
      if (limit != null && used >= limit)
        return { tone: "danger", text: `You've used all ${limit} free trial requests. New requests are skipped until you choose a plan.`, cta: "Choose a plan" };
      if (t.endingSoon)
        return {
          tone: "warn",
          text: `Free trial: ${daysLeft} day${daysLeft === 1 ? "" : "s"} left, ${used} of ${limit} requests used.`,
          cta: "Choose a plan",
        };
      return null;
    }
    case "active": {
      if (limit == null) return null;
      const nextMonth = new Date(e.usageSince);
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      if (used >= limit)
        return { tone: "danger", text: `You've reached this month's ${limit} requests. New requests are skipped until ${fmtDate(nextMonth)}.`, cta: "Upgrade" };
      if (used >= limit * 0.8) return { tone: "warn", text: `You've used ${used} of ${limit} requests this month.`, cta: "Upgrade" };
      return null;
    }
  }
}
