import type { IngestResult, SkipReason } from "./types";

export const SKIP_REASON_TEXT: Record<SkipReason, string> = {
  no_sms_consent: "Phone only, no SMS consent",
  no_channel: "No usable phone or email",
  asked_recently: "Already asked recently",
  too_old: "Service is too old",
  opted_out: "Customer opted out",
  subscription_inactive: "Subscription inactive",
  plan_limit: "Monthly plan limit reached",
};

/** Stable public JSON shape for API responses and UI result tables. */
export function presentResult(r: IngestResult) {
  switch (r.status) {
    case "scheduled":
      return { status: r.status, id: r.request.id, channel: r.request.channel, sendAt: r.request.sendAt?.toISOString() };
    case "skipped":
      return { status: r.status, id: r.request.id, reason: r.reason, message: SKIP_REASON_TEXT[r.reason] };
    case "duplicate":
      return { status: r.status, id: r.existingId };
    case "invalid":
      return { status: r.status, errors: r.errors };
  }
}
