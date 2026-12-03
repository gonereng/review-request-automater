import { NextResponse } from "next/server";
import { adminTables } from "@/lib/appwrite/server";
import { getBusinessByWidgetKey } from "@/lib/appwrite/system";
import { checkRateLimits } from "@/lib/auth/rate-limit";
import { clientIp } from "@/lib/auth/session";
import { getEntitlement } from "@/lib/billing/entitlement";
import { googlePlacesSource, placesReviewsEnabled } from "@/lib/reviews/google-places";
import type { WidgetFeed } from "@/lib/reviews/types";
import { isBot, isWidgetKey, monthWindow, widgetLanguage, widgetMonthlyLimit } from "@/lib/reviews/widget";

const MIN = 60_000;

// Embedded on customers' websites, so any origin may read it. No cookies are involved.
// no-store: Google's terms don't allow caching Places content, including in browsers or CDNs.
const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: HEADERS });

/**
 * Widget data for one business. Every "full" response calls Google (billed per call), so it is
 * guarded by: the business's plan and monthly view limit, a per-visitor limit, a global daily
 * limit and a crawler check. When any of them says no, the widget still works in "link" mode:
 * just the "Review us on Google" button, without Google content and without an API call.
 */
export async function GET(req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!isWidgetKey(key)) return json({ error: "Unknown widget" }, 404);

  const business = await getBusinessByWidgetKey(adminTables(), key);
  if (!business?.widgetEnabled) return json({ error: "This widget is turned off" }, 404);

  const linkOnly: WidgetFeed = {
    mode: "link",
    source: "google_places",
    business: { name: business.name, writeReviewUrl: business.googleReviewUrl },
    place: null,
    reviews: [],
  };

  const now = new Date();
  const ent = getEntitlement(business, { now, timezone: business.timezone, billingMode: process.env.BILLING_MODE });
  const monthlyLimit = widgetMonthlyLimit(ent);
  if (!business.googlePlaceId || !placesReviewsEnabled() || monthlyLimit <= 0 || isBot(req.headers.get("user-agent"))) return json(linkOnly);

  const ip = await clientIp();
  const limit = await checkRateLimits([
    { key: `widget:ip:${ip}`, limit: 60, windowMs: 10 * MIN },
    { key: `widget:global`, limit: Number(process.env.GOOGLE_PLACES_WIDGET_DAILY_LIMIT) || 2000, windowMs: 24 * 60 * MIN },
    ...(Number.isFinite(monthlyLimit) ? [{ key: `widget:month:${business.id}`, limit: monthlyLimit, window: monthWindow(now, business.timezone) }] : []),
  ]);
  if (!limit.ok) return json(linkOnly);

  try {
    const language = widgetLanguage(new URL(req.url).searchParams.get("lang"));
    const data = await googlePlacesSource().fetch({ placeId: business.googlePlaceId }, { language });
    return json({ ...linkOnly, mode: "full", ...data } satisfies WidgetFeed);
  } catch (err) {
    console.error(`Widget reviews failed for business ${business.id}:`, err);
    return json(linkOnly);
  }
}
