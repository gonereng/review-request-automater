import type Stripe from "stripe";
import { adminTables } from "@/lib/appwrite/server";
import { stripe, syncSubscription } from "@/lib/billing/stripe";

/**
 * Stripe → app. Configure in Stripe (Developers → Webhooks) with the events below and put the
 * signing secret in STRIPE_WEBHOOK_SECRET. Each event just triggers a re-sync of the subscription,
 * so duplicates and out-of-order delivery are harmless.
 */
const SUBSCRIPTION_EVENTS = new Set([
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
]);

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");
  if (!secret) return new Response("Webhook not configured", { status: 500 });
  if (!signature) return new Response("Missing Stripe signature", { status: 400 });

  let event: Stripe.Event;
  try {
    // Signature is computed over the raw body, so read it as text before parsing.
    event = stripe().webhooks.constructEvent(await req.text(), signature, secret);
  } catch (err) {
    console.warn("Stripe webhook signature check failed:", (err as Error).message);
    return new Response("Invalid signature", { status: 400 });
  }

  let subscriptionId: string | null = null;
  if (SUBSCRIPTION_EVENTS.has(event.type)) {
    subscriptionId = (event.data.object as Stripe.Subscription).id;
  } else if (event.type === "checkout.session.completed") {
    const s = event.data.object as Stripe.Checkout.Session;
    subscriptionId = typeof s.subscription === "string" ? s.subscription : (s.subscription?.id ?? null);
  }
  if (!subscriptionId) return Response.json({ received: true, ignored: event.type });

  try {
    const businessId = await syncSubscription(adminTables(), subscriptionId);
    return Response.json({ received: true, businessId });
  } catch (err) {
    console.error("Stripe webhook sync failed", err);
    return new Response("Sync failed", { status: 500 }); // Stripe retries
  }
}
