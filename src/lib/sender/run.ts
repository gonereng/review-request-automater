import { getEntitlement } from "@/lib/billing/entitlement";
import { pickChannel } from "@/lib/intake/ingest";
import { clampToSendingWindow } from "@/lib/intake/schedule";
import type { Business, ReviewRequest } from "@/lib/intake/types";
import { emailContent, smsBody } from "./templates";
import type { EmailProvider, RunSummary, SendOutcome, SenderConfig, SenderStore, SmsProvider } from "./types";

const LOCK = "send-due";
/** A `sending` row older than this means a run crashed between "claim" and "record result". */
const STUCK_AFTER_MS = 15 * 60_000;
/** Wait before retry n (1-based). Long enough for a misconfigured key to be fixed. */
const RETRY_DELAYS_MS = [5, 30, 120, 360].map((m) => m * 60_000);

export const DEFAULT_SENDER_CONFIG: Omit<SenderConfig, "appUrl"> = {
  maxAttempts: 5,
  batchSize: 200,
  timeBudgetMs: 4 * 60_000,
};

interface Deps {
  store: SenderStore;
  sms: SmsProvider | null; // null = SMS not configured
  email: EmailProvider | null;
  config: SenderConfig;
  now?: () => Date;
  log?: (msg: string) => void;
  /** "off" disables plan limits (development / self-hosting). */
  billingMode?: string;
}

/** Per-run view of a business: its settings plus how many more requests its plan allows. */
interface BusinessContext {
  business: Business;
  canSend: boolean;
  remaining: number;
}

async function loadContext(id: string, deps: Deps, now: Date): Promise<BusinessContext | null> {
  const business = await deps.store.getBusiness(id);
  if (!business) return null;
  const ent = getEntitlement(business, { now, timezone: business.timezone, billingMode: deps.billingMode });
  const used = ent.canSend && Number.isFinite(ent.limit) ? await deps.store.countSentSince(id, ent.usageSince) : 0;
  return { business, canSend: ent.canSend, remaining: ent.limit - used };
}

/**
 * One sender run (called every few minutes by the scheduled function):
 *   1. take a lock so overlapping runs never double-send
 *   2. mark crashed in-flight messages as failed (never resend: the customer may already have it)
 *   3. send everything that's due, re-checking business settings, opt-outs and the sending window
 */
export async function sendDueRequests(deps: Deps): Promise<RunSummary> {
  const now = deps.now ?? (() => new Date());
  const log = deps.log ?? (() => {});
  const summary: RunSummary = { locked: false, sent: 0, retrying: 0, failed: 0, skipped: 0, deferred: 0, recoveredStuck: 0 };
  const startedAt = now().getTime();

  if (!(await deps.store.acquireLock(LOCK, deps.config.timeBudgetMs + 60_000, now()))) {
    log("Another run holds the lock; exiting.");
    return { ...summary, locked: true };
  }

  try {
    for (const r of await deps.store.listStuckSending(new Date(now().getTime() - STUCK_AFTER_MS), 100)) {
      await deps.store.updateRequest(r.id, {
        status: "failed",
        error: "Send outcome unknown (run interrupted). Not retried to avoid a duplicate message.",
      });
      summary.recoveredStuck++;
    }

    const contexts = new Map<string, BusinessContext | null>();
    const due = await deps.store.listDue(now(), deps.config.batchSize);
    log(`${due.length} due request(s).`);

    for (const req of due) {
      if (now().getTime() - startedAt > deps.config.timeBudgetMs) {
        log("Time budget used up; the rest goes out next run.");
        break;
      }
      if (!contexts.has(req.businessId)) contexts.set(req.businessId, await loadContext(req.businessId, deps, now()));
      const outcome = await processOne(req, contexts.get(req.businessId) ?? null, deps, now());
      summary[outcome]++;
    }
  } finally {
    await deps.store.releaseLock(LOCK);
  }
  return summary;
}

type Outcome = "sent" | "retrying" | "failed" | "skipped" | "deferred";

async function processOne(req: ReviewRequest, ctx: BusinessContext | null, deps: Deps, now: Date): Promise<Outcome> {
  const { store } = deps;

  if (!ctx) {
    await store.updateRequest(req.id, { status: "cancelled", error: "Business no longer exists" });
    return "skipped";
  }
  const { business } = ctx;

  // Plan limits: skip rather than hold — a request sent weeks late after an upgrade feels odd.
  if (!ctx.canSend || ctx.remaining <= 0) {
    await store.updateRequest(req.id, { status: "skipped", skipReason: ctx.canSend ? "plan_limit" : "subscription_inactive", sendAt: null });
    return "skipped";
  }

  // The run may be late (outage, backlog): don't text people at 23:00.
  const windowStart = clampToSendingWindow(now, business);
  if (windowStart.getTime() > now.getTime()) {
    await store.updateRequest(req.id, { sendAt: windowStart });
    return "deferred";
  }

  // Settings and opt-outs can change between intake and sending, so decide the channel again.
  // Channels whose provider isn't configured count as disabled.
  const optedOut = await store.optedOut(business.id, [req.phone, req.email].filter((a): a is string => !!a));
  const pick = pickChannel(
    { smsEnabled: business.smsEnabled && !!deps.sms, emailEnabled: business.emailEnabled && !!deps.email },
    { phone: req.phone, email: req.email, smsConsent: req.smsConsent },
    optedOut,
  );
  if ("skipReason" in pick) {
    await store.updateRequest(req.id, { status: "skipped", skipReason: pick.skipReason, sendAt: null });
    return "skipped";
  }
  const channel = pick.channel;
  const attempts = req.attempts + 1;

  // Claim before calling the provider. If we crash after this, the row stays "sending" and is
  // later marked failed instead of being sent twice.
  // Also the last check that the owner hasn't removed the request in the meantime.
  if (!(await store.updateRequest(req.id, { status: "sending", channel, attempts }))) return "skipped";

  let result: SendOutcome;
  try {
    result =
      channel === "sms"
        ? await deps.sms!.sendSms({ to: req.phone!, body: smsBody(business, req, deps.config.appUrl), idempotencyKey: req.id })
        : await deps.email!.sendEmail({
            to: req.email!,
            fromName: business.name,
            idempotencyKey: req.id,
            ...emailContent(business, req, deps.config.appUrl),
          });
  } catch (e) {
    result = { ok: false, permanent: false, error: `Unexpected error: ${(e as Error).message}` };
  }

  if (result.ok) {
    ctx.remaining--;
    await store.updateRequest(req.id, { status: "sent", sentAt: now, providerMessageId: result.providerMessageId, error: null });
    return "sent";
  }

  if (result.optOut) {
    await store.addOptOut(business.id, channel, channel === "sms" ? req.phone! : req.email!, "provider");
  }
  if (result.permanent || attempts >= deps.config.maxAttempts) {
    await store.updateRequest(req.id, { status: "failed", error: result.error });
    return "failed";
  }
  const delay = RETRY_DELAYS_MS[Math.min(attempts - 1, RETRY_DELAYS_MS.length - 1)];
  await store.updateRequest(req.id, { status: "pending", sendAt: new Date(now.getTime() + delay), error: result.error });
  return "retrying";
}
