import { NextResponse } from "next/server";
import { adminTables } from "@/lib/appwrite/server";
import { AppwriteIntakeRepo } from "@/lib/appwrite/repo";
import { BusinessScope } from "@/lib/appwrite/scope";
import { businessIdForApiKey } from "@/lib/appwrite/system";
import { checkRateLimits } from "@/lib/auth/rate-limit";
import { ingestBatch, ingestEvent, summarize } from "@/lib/intake/ingest";
import { presentResult } from "@/lib/intake/present";

const MAX_BATCH = 100;
/** Per business. A batch counts once, so bulk senders should batch. */
const REQUESTS_PER_MINUTE = 120;

const error = (status: number, message: string) => NextResponse.json({ error: message }, { status });

/**
 * POST /api/v1/events — report a completed service.
 *
 *   Authorization: Bearer rra_live_…
 *   Body: one event                     → { status, id, … }
 *         { "events": [ …up to 100 ] }  → { summary, results: [ … ] }
 *
 * Event: { customerName, phone?, email?, smsConsent?, completedAt?, externalId?, staffName?, serviceType? }
 * Re-sending the same externalId is safe (returns "duplicate").
 */
export async function POST(req: Request) {
  const db = adminTables();
  const businessId = await businessIdForApiKey(db, req.headers.get("authorization"));
  if (!businessId) return error(401, "Missing or invalid API key");

  const limit = await checkRateLimits([{ key: `api:${businessId}`, limit: REQUESTS_PER_MINUTE, windowMs: 60_000 }]);
  if (!limit.ok)
    return NextResponse.json(
      { error: `Too many requests: max ${REQUESTS_PER_MINUTE} per minute. Send up to ${MAX_BATCH} events per request with {"events": [...]}.` },
      { status: 429, headers: { "Retry-After": String(Math.ceil(limit.retryAfterMs / 1000)) } },
    );
  // From here on, everything is locked to the API key's business.
  const scope = new BusinessScope(db, businessId);
  const business = await scope.getBusiness();
  if (!business) return error(401, "API key's business no longer exists");

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return error(400, "Body must be valid JSON");
  }
  if (typeof body !== "object" || body === null) return error(400, "Body must be a JSON object");

  const repo = new AppwriteIntakeRepo(scope);

  if ("events" in body) {
    const events = (body as { events: unknown }).events;
    if (!Array.isArray(events)) return error(400, '"events" must be an array');
    if (events.length === 0 || events.length > MAX_BATCH) return error(400, `"events" must contain 1–${MAX_BATCH} items`);
    const results = await ingestBatch(repo, business, events, "webhook");
    return NextResponse.json({ summary: summarize(results), results: results.map(presentResult) });
  }

  const result = await ingestEvent(repo, business, body, "webhook");
  const status = result.status === "invalid" ? 422 : result.status === "duplicate" ? 200 : 201;
  return NextResponse.json(presentResult(result), { status });
}
