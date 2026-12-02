import Stripe from "stripe";
import type { TablesDB } from "node-appwrite";
import { BusinessScope } from "@/lib/appwrite/scope";
import { getBusinessById, getBusinessByStripeCustomer } from "@/lib/appwrite/system";
import type { Business } from "@/lib/intake/types";
import { planForPriceId, priceIdForPlan, type PlanId } from "./plans";

type Env = Record<string, string | undefined>;

let client: Stripe | null = null;
/** Lazy so builds and pages work without Stripe keys. */
export function stripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY is not set");
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY);
  return client;
}

export const billingConfigured = (env: Env = process.env) =>
  !!(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET && env.STRIPE_PRICE_STARTER && env.STRIPE_PRICE_PRO);

/** Statuses after which a subscription can't come back; a new checkout is needed. */
const ENDED = new Set(["canceled", "incomplete_expired"]);

/** The billing fields we mirror from a Stripe subscription. Pure, for testing. */
export function subscriptionToBilling(sub: Stripe.Subscription, env: Env) {
  const items = sub.items.data;
  // With API 2025-03-31+ the billing period lives on the items, not the subscription.
  const periodEnd = Math.max(0, ...items.map((i) => i.current_period_end ?? 0));
  const plan = items.map((i) => planForPriceId(i.price.id, env)).find((p): p is PlanId => !!p) ?? null;
  return {
    stripeSubscriptionId: sub.id,
    stripeCustomerId: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
    plan,
    subscriptionStatus: sub.status,
    currentPeriodEnd: periodEnd ? new Date(periodEnd * 1000) : null,
    cancelAtPeriodEnd: sub.cancel_at_period_end || !!sub.cancel_at,
  };
}

/**
 * Re-reads the subscription from Stripe and stores its current state. Always fetching (instead
 * of trusting the event payload) makes webhook handling order-independent and idempotent.
 */
export async function syncSubscription(db: TablesDB, subscriptionId: string, env: Env = process.env): Promise<string | null> {
  const sub = await stripe().subscriptions.retrieve(subscriptionId);
  const billing = subscriptionToBilling(sub, env);
  const business =
    (sub.metadata?.businessId ? await getBusinessById(db, sub.metadata.businessId) : null) ??
    (await getBusinessByStripeCustomer(db, billing.stripeCustomerId));
  if (!business) {
    console.warn(`Stripe subscription ${sub.id} doesn't match any business`);
    return null;
  }
  // An old, ended subscription must not overwrite a newer one (e.g. after re-subscribing).
  if (business.stripeSubscriptionId && business.stripeSubscriptionId !== sub.id && ENDED.has(sub.status)) return business.id;

  await new BusinessScope(db, business.id).updateBusiness(billing);
  return business.id;
}

async function ensureCustomer(scope: BusinessScope, business: Business, email: string): Promise<string> {
  if (business.stripeCustomerId) return business.stripeCustomerId;
  const customer = await stripe().customers.create(
    { email, name: business.name, metadata: { businessId: business.id } },
    // Double clicks within 24h reuse the same customer instead of creating duplicates.
    { idempotencyKey: `customer-${business.id}` },
  );
  await scope.updateBusiness({ stripeCustomerId: customer.id });
  return customer.id;
}

/**
 * Cancels the subscription right away (no further charges, no refund), e.g. when the account is
 * deleted. Already-cancelled or unknown subscriptions are fine.
 */
export async function cancelSubscriptionNow(business: Business): Promise<void> {
  if (!hasLiveSubscription(business)) return;
  try {
    await stripe().subscriptions.cancel(business.stripeSubscriptionId!);
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === "resource_missing") return;
    throw err;
  }
}

export const hasLiveSubscription = (b: Business) => !!b.stripeSubscriptionId && !!b.subscriptionStatus && !ENDED.has(b.subscriptionStatus);

/** Stripe Checkout for a new subscription. Existing subscribers change plans in the portal instead. */
export async function createCheckoutUrl(scope: BusinessScope, business: Business, plan: PlanId, email: string, appUrl: string): Promise<string> {
  const price = priceIdForPlan(plan, process.env);
  if (!price) throw new Error(`STRIPE_PRICE_${plan.toUpperCase()} is not set`);
  const customer = await ensureCustomer(scope, business, email);
  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    customer,
    line_items: [{ price, quantity: 1 }],
    client_reference_id: business.id,
    subscription_data: { metadata: { businessId: business.id } },
    allow_promotion_codes: true,
    success_url: `${appUrl}/dashboard/billing?checkout=success`,
    cancel_url: `${appUrl}/dashboard/billing`,
  });
  if (!session.url) throw new Error("Stripe didn't return a checkout URL");
  return session.url;
}

/** Stripe's hosted page for changing plan, card, cancelling and downloading invoices. */
export async function createPortalUrl(business: Business, appUrl: string): Promise<string> {
  if (!business.stripeCustomerId) throw new Error("No Stripe customer yet");
  const session = await stripe().billingPortal.sessions.create({ customer: business.stripeCustomerId, return_url: `${appUrl}/dashboard/billing` });
  return session.url;
}
