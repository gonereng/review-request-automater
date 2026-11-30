import { adminTables } from "@/lib/appwrite/server";
import { getCurrentBusiness } from "@/lib/auth/current-business";
import { PLANS, PLAN_IDS, TRIAL } from "@/lib/billing/plans";
import { getBillingStatus } from "@/lib/billing/status";
import { billingConfigured, hasLiveSubscription } from "@/lib/billing/stripe";
import { choosePlan, openBillingPortal } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Billing · Review Requests" };

const STATUS_TEXT: Record<string, string> = {
  trial: "Free trial",
  active: "Active",
  past_due: "Payment failed",
  trial_expired: "Trial ended",
  inactive: "Ended",
  unlimited: "Billing off",
};

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ checkout?: string }> }) {
  const { checkout } = await searchParams;
  const business = await getCurrentBusiness();
  const { entitlement: e, used, limit } = await getBillingStatus(adminTables(), business);
  const configured = billingConfigured();
  const live = hasLiveSubscription(business);
  const fmt = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: business.timezone });
  const currentPlan = e.kind === "active" || e.kind === "past_due" ? e.plan : null;

  let detail = "";
  if (e.kind === "trial") detail = `Ends ${fmt.format(e.trialEndsAt!)}. Includes ${TRIAL.requests} review requests, no card needed.`;
  else if (currentPlan && business.cancelAtPeriodEnd && business.currentPeriodEnd)
    detail = `${PLANS[currentPlan].name} plan, cancelled. Sending stops after ${fmt.format(business.currentPeriodEnd)}.`;
  else if (currentPlan && business.currentPeriodEnd) detail = `${PLANS[currentPlan].name} plan, renews ${fmt.format(business.currentPeriodEnd)}.`;
  else if (e.kind === "past_due") detail = "Stripe will retry the payment. Update your card to avoid interruptions.";
  else if (e.kind === "trial_expired" || e.kind === "inactive") detail = "Review requests are paused. Choose a plan to start sending again.";
  else if (e.kind === "unlimited") detail = "BILLING_MODE=off: no plan limits on this server.";

  const pct = limit ? Math.min(100, Math.round((used / limit) * 100)) : 0;

  return (
    <div className="max-w-4xl space-y-8">
      <h1 className="text-2xl font-semibold">Billing</h1>

      {checkout === "success" && (
        <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {e.kind === "active" ? "Thanks! Your plan is active." : "Thanks! Your payment went through. Your plan activates within a minute; refresh this page if it doesn't show yet."}
        </p>
      )}
      {!configured && e.kind !== "unlimited" && (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Billing isn&apos;t set up on this server yet (Stripe keys missing), so plans can&apos;t be bought.
        </p>
      )}

      <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-sm text-zinc-600">Status</div>
            <div className="text-xl font-semibold">{STATUS_TEXT[e.kind]}</div>
            <p className="mt-1 text-sm text-zinc-600">{detail}</p>
          </div>
          {business.stripeCustomerId && configured && (
            <form action={openBillingPortal}>
              <button className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-50">
                {e.kind === "past_due" ? "Update payment method" : "Manage billing & invoices"}
              </button>
            </form>
          )}
        </div>
        {limit != null && limit > 0 && (
          <div className="space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-zinc-600">{e.kind === "trial" ? "Requests used in your trial" : "Requests sent this month"}</span>
              <span className="tabular-nums">
                {used} of {limit}
              </span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-zinc-100"
              role="meter"
              aria-valuemin={0}
              aria-valuemax={limit}
              aria-valuenow={used}
              aria-label="Requests used"
            >
              <div className={`h-full rounded-full ${pct >= 100 ? "bg-red-600" : pct >= 80 ? "bg-amber-500" : "bg-zinc-900"}`} style={{ width: `${pct}%` }} />
            </div>
            <p className="text-xs text-zinc-500">
              {e.kind === "trial" ? "When you run out, new requests are skipped until you choose a plan." : "Resets on the 1st. Requests over the limit are skipped, not sent late."}
            </p>
          </div>
        )}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {PLAN_IDS.map((id) => {
          const p = PLANS[id];
          const isCurrent = currentPlan === id;
          return (
            <div key={id} className={`flex flex-col rounded-lg border bg-white p-5 ${isCurrent ? "border-zinc-900" : "border-zinc-200"}`}>
              <div className="flex items-baseline justify-between">
                <h2 className="text-lg font-semibold">{p.name}</h2>
                {isCurrent && <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-xs font-medium text-white">Current plan</span>}
              </div>
              <div className="mt-2">
                <span className="text-3xl font-semibold">${p.priceMonthly}</span>
                <span className="text-zinc-600"> / month</span>
              </div>
              <ul className="mt-4 flex-1 space-y-1.5 text-sm text-zinc-700">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <span aria-hidden>✓</span>
                    {f}
                  </li>
                ))}
              </ul>
              <form action={choosePlan} className="mt-5">
                <input type="hidden" name="plan" value={id} />
                <button
                  disabled={!configured || isCurrent}
                  className="w-full rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:cursor-not-allowed disabled:bg-zinc-300"
                >
                  {isCurrent ? "Your plan" : live ? `Switch to ${p.name}` : `Choose ${p.name}`}
                </button>
              </form>
            </div>
          );
        })}
      </section>
      <p className="text-xs text-zinc-500">
        Payments are handled by Stripe. Cancel anytime from “Manage billing”. Your plan stays active until the end of the paid month.
      </p>
    </div>
  );
}
