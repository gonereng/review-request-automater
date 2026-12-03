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
  /**
   * Review widget views per calendar month. Each view is a Google Places API call billed to us
   * (Place Details Enterprise + Atmosphere: $25 per 1,000 after 1,000 free a month, Dec 2026),
   * because Google doesn't allow storing reviews. Above the limit the widget shows only the
   * "Review us on Google" button, which costs nothing.
   */
  widgetViews: number;
  features: string[];
}

export const PLANS: Record<PlanId, Plan> = {
  starter: {
    id: "starter",
    name: "Starter",
    priceMonthly: 19,
    monthlyRequests: 150,
    widgetViews: 300,
    features: ["150 review requests a month", "SMS and email", "Manual entry, CSV import and webhook API", "Conversion dashboard", "Website review widget (300 views a month)"],
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceMonthly: 39,
    monthlyRequests: 600,
    widgetViews: 800,
    features: ["600 review requests a month", "Everything in Starter", "Review widget: 800 views a month", "Priority support"],
  },
};

export const PLAN_IDS = Object.keys(PLANS) as PlanId[];

/** Free trial: no card needed. Limited in requests too, because every SMS costs us money. */
export const TRIAL = { days: 14, requests: 50, widgetViews: 100 };

type Env = Record<string, string | undefined>;

export function priceIdForPlan(plan: PlanId, env: Env): string | null {
  return env[`STRIPE_PRICE_${plan.toUpperCase()}`] || null;
}

export function planForPriceId(priceId: string, env: Env): PlanId | null {
  return PLAN_IDS.find((p) => priceIdForPlan(p, env) === priceId) ?? null;
}
