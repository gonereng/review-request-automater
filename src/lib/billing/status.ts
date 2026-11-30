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
      const daysLeft = Math.max(0, Math.ceil((e.trialEndsAt!.getTime() - now.getTime()) / 86_400_000));
      if (limit != null && used >= limit)
        return { tone: "danger", text: `You've used all ${limit} free trial requests. New requests are skipped until you choose a plan.`, cta: "Choose a plan" };
      if (daysLeft <= 3 || (limit != null && used >= limit * 0.8))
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
