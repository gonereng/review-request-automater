/**
 * Plans and limits — the single place to change pricing.
 * Prices themselves live in Stripe; STRIPE_PRICE_* map Stripe price IDs to these plans.
 */
export type PlanId = "starter" | "pro";

export interface Plan {
  id: PlanId;
  name: string;
  priceMonthly: number; // USD, display only — Stripe is the source of truth for charges
  /** Review requests sent per calendar month (in the business's time zone). */
  monthlyRequests: number;
  features: string[];
}

export const PLANS: Record<PlanId, Plan> = {
  starter: {
    id: "starter",
    name: "Starter",
    priceMonthly: 19,
    monthlyRequests: 150,
    features: ["150 review requests a month", "SMS and email", "Manual entry, CSV import and webhook API", "Conversion dashboard"],
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceMonthly: 39,
    monthlyRequests: 600,
    features: ["600 review requests a month", "Everything in Starter", "Priority support"],
  },
};

export const PLAN_IDS = Object.keys(PLANS) as PlanId[];

/** Free trial: no card needed. Limited in requests too, because every SMS costs us money. */
export const TRIAL = { days: 14, requests: 50 };

type Env = Record<string, string | undefined>;

export function priceIdForPlan(plan: PlanId, env: Env): string | null {
  return env[`STRIPE_PRICE_${plan.toUpperCase()}`] || null;
}

export function planForPriceId(priceId: string, env: Env): PlanId | null {
  return PLAN_IDS.find((p) => priceIdForPlan(p, env) === priceId) ?? null;
}
