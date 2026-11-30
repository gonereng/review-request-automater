"use server";

import { redirect } from "next/navigation";
import { adminTables } from "@/lib/appwrite/server";
import { getCurrentBusiness } from "@/lib/auth/current-business";
import { appUrl, requireUser } from "@/lib/auth/session";
import { PLAN_IDS, type PlanId } from "@/lib/billing/plans";
import { createCheckoutUrl, createPortalUrl, hasLiveSubscription } from "@/lib/billing/stripe";

/** New subscribers go to Stripe Checkout; existing ones change plans in the portal (no double subscriptions). */
export async function choosePlan(form: FormData) {
  const plan = String(form.get("plan")) as PlanId;
  if (!PLAN_IDS.includes(plan)) throw new Error("Unknown plan");
  const [user, business] = [await requireUser(), await getCurrentBusiness()];
  const url = hasLiveSubscription(business)
    ? await createPortalUrl(business, appUrl())
    : await createCheckoutUrl(adminTables(), business, plan, user.email, appUrl());
  redirect(url);
}

export async function openBillingPortal() {
  const business = await getCurrentBusiness();
  redirect(await createPortalUrl(business, appUrl()));
}
