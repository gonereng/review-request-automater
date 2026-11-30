import { createHash, randomBytes } from "node:crypto";
import { eventInputSchema, formatZodErrors } from "./schema";
import { normalizeEmail, normalizePhone, parseCompletedAt } from "./normalize";
import { computeSendAt } from "./schedule";
import {
  DuplicateKeyError,
  type Business,
  type Channel,
  type IngestResult,
  type IntakeRepo,
  type IntakeSource,
  type NewReviewRequest,
  type SkipReason,
} from "./types";

/** Services older than this are recorded but not asked about — a review ask weeks later feels odd. */
export const MAX_AGE_DAYS = 30;
/** Allow small clock skew from source systems. */
const MAX_FUTURE_MS = 10 * 60_000;

export function buildDedupeKey(
  businessId: string,
  parts: { externalId?: string; phone: string | null; email: string | null; completedAt: Date },
): string {
  const raw = parts.externalId
    ? `${businessId}|ext|${parts.externalId}`
    : // No external ID: same contact + same minute = same service (catches double-submits).
      `${businessId}|auto|${parts.phone ?? ""}|${parts.email ?? ""}|${Math.floor(parts.completedAt.getTime() / 60_000)}`;
  return createHash("sha256").update(raw).digest("hex");
}

export const newLinkToken = () => randomBytes(9).toString("base64url");

export function pickChannel(
  business: Pick<Business, "smsEnabled" | "emailEnabled">,
  contact: { phone: string | null; email: string | null; smsConsent: boolean },
  optedOut: Set<string> = new Set(),
): { channel: Channel } | { skipReason: SkipReason } {
  const smsBlocked = !!contact.phone && optedOut.has(contact.phone);
  const emailBlocked = !!contact.email && optedOut.has(contact.email);
  if (smsBlocked || emailBlocked) {
    const rest = pickChannel(
      business,
      { ...contact, phone: smsBlocked ? null : contact.phone, email: emailBlocked ? null : contact.email },
    );
    return "channel" in rest ? rest : { skipReason: "opted_out" };
  }
  if (contact.phone && contact.smsConsent && business.smsEnabled) return { channel: "sms" };
  if (contact.email && business.emailEnabled) return { channel: "email" };
  if (contact.phone && !contact.smsConsent && business.smsEnabled) return { skipReason: "no_sms_consent" };
  return { skipReason: "no_channel" };
}

/**
 * The single entry point for every intake source. Validates and normalizes the input,
 * drops duplicates, applies the "don't ask again" cooldown, and stores a review request
 * that is either `pending` (with a sendAt) or `skipped` (with a reason, visible on the dashboard).
 */
export async function ingestEvent(
  repo: IntakeRepo,
  business: Business,
  raw: unknown,
  source: IntakeSource,
  now: Date = new Date(),
): Promise<IngestResult> {
  const parsed = eventInputSchema.safeParse(raw);
  if (!parsed.success) return { status: "invalid", errors: formatZodErrors(parsed.error) };
  const input = parsed.data;

  const errors: string[] = [];
  const phone = input.phone ? normalizePhone(input.phone, business.country) : null;
  if (input.phone && !phone) errors.push(`phone: "${input.phone}" is not a valid phone number`);
  const email = input.email ? normalizeEmail(input.email) : null;

  const completedAt = parseCompletedAt(input.completedAt, {
    timezone: business.timezone,
    country: business.country,
    now,
  });
  if (!completedAt) errors.push(`completedAt: "${String(input.completedAt)}" is not a recognized date`);
  else if (completedAt.getTime() > now.getTime() + MAX_FUTURE_MS)
    errors.push("completedAt: is in the future");

  if (errors.length || !completedAt) return { status: "invalid", errors };

  const dedupeKey = buildDedupeKey(business.id, { externalId: input.externalId, phone, email, completedAt });
  const existing = await repo.findByDedupeKey(business.id, dedupeKey);
  if (existing) return { status: "duplicate", existingId: existing.id };

  let skipReason: SkipReason | null = null;
  let channel: Channel | null = null;

  const ageDays = (now.getTime() - completedAt.getTime()) / 86_400_000;
  if (ageDays > MAX_AGE_DAYS) {
    skipReason = "too_old";
  } else {
    const since = new Date(now.getTime() - business.cooldownDays * 86_400_000);
    const recent = await repo.findRecentForContact(business.id, { phone, email }, since);
    if (recent) {
      skipReason = "asked_recently";
    } else {
      const optedOut = await repo.optedOut(business.id, [phone, email].filter((a): a is string => !!a));
      const pick = pickChannel(business, { phone, email, smsConsent: input.smsConsent }, optedOut);
      if ("channel" in pick) channel = pick.channel;
      else skipReason = pick.skipReason;
    }
  }

  const data: NewReviewRequest = {
    businessId: business.id,
    source,
    externalId: input.externalId ?? null,
    dedupeKey,
    customerName: input.customerName,
    phone,
    email,
    smsConsent: input.smsConsent,
    channel,
    completedAt,
    sendAt: skipReason ? null : computeSendAt(completedAt, business, now),
    status: skipReason ? "skipped" : "pending",
    skipReason,
    staffName: input.staffName ?? null,
    serviceType: input.serviceType ?? null,
    linkToken: newLinkToken(),
  };

  try {
    const request = await repo.create(data);
    return skipReason ? { status: "skipped", reason: skipReason, request } : { status: "scheduled", request };
  } catch (err) {
    if (err instanceof DuplicateKeyError) {
      const winner = await repo.findByDedupeKey(business.id, dedupeKey);
      return { status: "duplicate", existingId: winner?.id ?? "unknown" };
    }
    throw err;
  }
}

/** Sequential on purpose: later rows must see earlier ones for dedupe and cooldown. */
export async function ingestBatch(
  repo: IntakeRepo,
  business: Business,
  rows: unknown[],
  source: IntakeSource,
  now: Date = new Date(),
): Promise<IngestResult[]> {
  const results: IngestResult[] = [];
  for (const row of rows) results.push(await ingestEvent(repo, business, row, source, now));
  return results;
}

export function summarize(results: IngestResult[]) {
  const counts = { scheduled: 0, skipped: 0, duplicate: 0, invalid: 0 };
  for (const r of results) counts[r.status]++;
  return counts;
}
