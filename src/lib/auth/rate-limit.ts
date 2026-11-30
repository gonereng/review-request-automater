/**
 * Fixed-window rate limiter. Needed because requests made with an Appwrite API key skip
 * Appwrite's own per-IP limits, so password guessing and magic-link spam must be stopped here.
 *
 * In-memory: fine for one server process. With several instances (e.g. serverless), move the
 * counters to a shared store (Redis/Upstash or an Appwrite table) so limits apply across them.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): { ok: boolean; retryAfterMs: number } {
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 10_000) for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
    return { ok: true, retryAfterMs: 0 };
  }
  if (b.count >= limit) return { ok: false, retryAfterMs: b.resetAt - now };
  b.count++;
  return { ok: true, retryAfterMs: 0 };
}

/** True only if every key is under its limit. All keys are counted. */
export function rateLimitAll(checks: { key: string; limit: number; windowMs: number }[], now = Date.now()) {
  return checks.map((c) => rateLimit(c.key, c.limit, c.windowMs, now)).every((r) => r.ok);
}
