import { randomBytes } from "node:crypto";
import { DateTime } from "luxon";
import type { Window } from "@/lib/auth/rate-limit";
import type { Entitlement } from "@/lib/billing/entitlement";
import { PLANS, TRIAL } from "@/lib/billing/plans";

/** Public ID in the embed code. Random, so it reveals nothing and can be rotated. */
export const newWidgetKey = () => randomBytes(16).toString("base64url");
export const isWidgetKey = (k: string) => /^[A-Za-z0-9_-]{22}$/.test(k);

/** Widget views allowed this month for an entitlement (see Plan.widgetViews for why there's a limit). */
export function widgetMonthlyLimit(ent: Entitlement): number {
  switch (ent.kind) {
    case "unlimited":
      return Number.POSITIVE_INFINITY;
    case "trial":
      return TRIAL.widgetViews;
    case "active":
    case "past_due":
      return ent.plan ? PLANS[ent.plan].widgetViews : 0;
    default:
      return 0;
  }
}

/** The calendar month containing `now`, in the business's time zone. */
export function monthWindow(now: Date, timezone: string): Window {
  const start = DateTime.fromJSDate(now).setZone(timezone).startOf("month");
  return { start: start.toMillis(), end: start.plus({ months: 1 }).toMillis() };
}

/** Language for Google's text ("2 weeks ago", translations): "en", "de", "pt-BR"… Defaults to English. */
export function widgetLanguage(raw: string | null): string {
  return raw && /^[a-z]{2,3}(-[A-Z]{2})?$/.test(raw) ? raw : "en";
}

/**
 * Crawlers that run JavaScript (Googlebot renders pages) would otherwise spend the business's
 * widget views. They get the free "link" mode instead.
 */
export const isBot = (userAgent: string | null) =>
  !userAgent || /bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|facebookexternalhit|embedly|curl|wget|python|node-fetch/i.test(userAgent);
