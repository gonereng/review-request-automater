/**
 * Fixed-window rate limiter with a shared store. Needed because requests made with an Appwrite
 * API key skip Appwrite's own per-IP limits, so password guessing, magic-link spam and test-send
 * abuse must be stopped here, and the counts must be shared by every server instance.
 *
 * Store: Appwrite table `rate_limits` by default (atomic increments, works across instances).
 * RATE_LIMIT_STORE=memory keeps counts in this process only (tests, single-process dev).
 */
import { AppwriteRateLimitStore } from "@/lib/appwrite/rate-limit-store";
import { adminTables } from "@/lib/appwrite/server";

export interface RateLimitStore {
  /** Counts one hit for `key` in the window containing `now`; returns the new count (atomically). */
  hit(key: string, windowMs: number, now: number): Promise<{ count: number; resetAt: number }>;
}

export const windowStart = (now: number, windowMs: number) => Math.floor(now / windowMs) * windowMs;

export class MemoryRateLimitStore implements RateLimitStore {
  private buckets = new Map<string, { count: number; resetAt: number }>();

  async hit(key: string, windowMs: number, now: number) {
    const start = windowStart(now, windowMs);
    const id = `${key}|${windowMs}|${start}`;
    const b = this.buckets.get(id) ?? { count: 0, resetAt: start + windowMs };
    b.count++;
    this.buckets.set(id, b);
    if (this.buckets.size > 10_000) for (const [k, v] of this.buckets) if (v.resetAt <= now) this.buckets.delete(k);
    return { ...b };
  }
}

let defaultStore: RateLimitStore | null = null;
function getDefaultStore(): RateLimitStore {
  defaultStore ??= process.env.RATE_LIMIT_STORE === "memory" ? new MemoryRateLimitStore() : new AppwriteRateLimitStore(adminTables());
  return defaultStore;
}

export interface RateLimitCheck {
  key: string;
  limit: number;
  windowMs: number;
}

/**
 * Counts a hit on every key and allows the request only if all are within their limits.
 * Fails open (allows) if the store is unreachable: an outage of the limiter shouldn't lock
 * everyone out, and the actions it protects need Appwrite anyway.
 */
export async function checkRateLimits(
  checks: RateLimitCheck[],
  opts: { store?: RateLimitStore; now?: number } = {},
): Promise<{ ok: boolean; retryAfterMs: number }> {
  const store = opts.store ?? getDefaultStore();
  const now = opts.now ?? Date.now();
  try {
    const results = await Promise.all(checks.map(async (c) => ({ c, r: await store.hit(c.key, c.windowMs, now) })));
    const blocked = results.filter(({ c, r }) => r.count > c.limit);
    return { ok: blocked.length === 0, retryAfterMs: Math.max(0, ...blocked.map(({ r }) => r.resetAt - now)) };
  } catch (err) {
    console.error("Rate limiter unavailable, allowing request:", err);
    return { ok: true, retryAfterMs: 0 };
  }
}
