import type { Models } from "node-appwrite";
import type { Business, ReviewRequest } from "@/lib/intake/types";

/** Row ⇄ domain conversions. No database access here. */

type Row = Models.DefaultRow;

export const toDate = (v: unknown) => (v ? new Date(v as string) : null);

export function rowToReviewRequest(row: Row): ReviewRequest {
  return {
    id: row.$id,
    businessId: row.businessId,
    source: row.source,
    externalId: row.externalId ?? null,
    dedupeKey: row.dedupeKey,
    customerName: row.customerName,
    phone: row.phone ?? null,
    email: row.email ?? null,
    smsConsent: !!row.smsConsent,
    channel: row.channel ?? null,
    completedAt: new Date(row.completedAt),
    sendAt: toDate(row.sendAt),
    status: row.status,
    skipReason: row.skipReason ?? null,
    staffName: row.staffName ?? null,
    serviceType: row.serviceType ?? null,
    linkToken: row.linkToken,
    attempts: row.attempts ?? 0,
    sentAt: toDate(row.sentAt),
    clickedAt: toDate(row.clickedAt),
    providerMessageId: row.providerMessageId ?? null,
    error: row.error ?? null,
    createdAt: new Date(row.$createdAt),
  };
}

export function rowToBusiness(row: Row): Business {
  return {
    id: row.$id,
    name: row.name,
    googleReviewUrl: row.googleReviewUrl,
    timezone: row.timezone,
    country: row.country,
    delayHours: row.delayHours,
    sendWindowStart: row.sendWindowStart,
    sendWindowEnd: row.sendWindowEnd,
    cooldownDays: row.cooldownDays,
    smsEnabled: !!row.smsEnabled,
    emailEnabled: !!row.emailEnabled,
    smsTemplate: row.smsTemplate ?? null,
    emailSubject: row.emailSubject ?? null,
    emailBody: row.emailBody ?? null,
    createdAt: new Date(row.$createdAt),
    trialEndsAt: toDate(row.trialEndsAt),
    plan: row.plan ?? null,
    subscriptionStatus: row.subscriptionStatus ?? null,
    currentPeriodEnd: toDate(row.currentPeriodEnd),
    cancelAtPeriodEnd: !!row.cancelAtPeriodEnd,
    stripeCustomerId: row.stripeCustomerId ?? null,
    stripeSubscriptionId: row.stripeSubscriptionId ?? null,
    googlePlaceId: row.googlePlaceId ?? null,
    widgetEnabled: !!row.widgetEnabled,
    widgetKey: row.widgetKey ?? null,
  };
}

export type NewBusiness = Omit<Business, "id" | "createdAt">;

/** Dates → ISO strings for Appwrite datetime columns. */
export function businessData(patch: Partial<NewBusiness>): Record<string, unknown> {
  const data: Record<string, unknown> = { ...patch };
  for (const k of ["trialEndsAt", "currentPeriodEnd"] as const)
    if (patch[k] !== undefined) data[k] = patch[k] ? patch[k]!.toISOString() : null;
  return data;
}
