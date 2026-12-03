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

/** A counting window: [start, end) in epoch milliseconds. */
export interface Window {
  start: number;
  end: number;
}

export interface RateLimitStore {
  /** Counts one hit for `key` in `window`; returns the new count (atomically). */
  hit(key: string, window: Window): Promise<{ count: number; resetAt: number }>;
  /** The current count for `key` in `window`, without counting a hit. */
  peek(key: string, window: Window): Promise<number>;
}

export const windowStart = (now: number, windowMs: number) => Math.floor(now / windowMs) * windowMs;

export class MemoryRateLimitStore implements RateLimitStore {
  private buckets = new Map<string, { count: number; resetAt: number }>();

  async hit(key: string, window: Window) {
    const id = `${key}|${window.start}|${window.end}`;
    const b = this.buckets.get(id) ?? { count: 0, resetAt: window.end };
    b.count++;
    this.buckets.set(id, b);
    if (this.buckets.size > 10_000) for (const [k, v] of this.buckets) if (v.resetAt <= window.start) this.buckets.delete(k);
    return { ...b };
  }

  async peek(key: string, window: Window) {
    return this.buckets.get(`${key}|${window.start}|${window.end}`)?.count ?? 0;
  }
}

let defaultStore: RateLimitStore | null = null;
function getDefaultStore(): RateLimitStore {
  defaultStore ??= process.env.RATE_LIMIT_STORE === "memory" ? new MemoryRateLimitStore() : new AppwriteRateLimitStore(adminTables());
  return defaultStore;
}

export type RateLimitCheck = {
  key: string;
  limit: number;
} & (
  | { /** Fixed windows of this length. */ windowMs: number; window?: never }
  | { /** An explicit window, e.g. a calendar month. */ window: Window; windowMs?: never }
);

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
    const windowOf = (c: RateLimitCheck): Window => {
      if (c.window) return c.window;
      const start = windowStart(now, c.windowMs);
      return { start, end: start + c.windowMs };
    };
    const results = await Promise.all(checks.map(async (c) => ({ c, r: await store.hit(c.key, windowOf(c)) })));
    const blocked = results.filter(({ c, r }) => r.count > c.limit);
    return { ok: blocked.length === 0, retryAfterMs: Math.max(0, ...blocked.map(({ r }) => r.resetAt - now)) };
  } catch (err) {
    console.error("Rate limiter unavailable, allowing request:", err);
    return { ok: true, retryAfterMs: 0 };
  }
}

/** How many hits `key` has in `window` (for usage displays). 0 if the store is unreachable. */
export async function peekCount(key: string, window: Window, opts: { store?: RateLimitStore } = {}): Promise<number> {
  try {
    return await (opts.store ?? getDefaultStore()).peek(key, window);
  } catch (err) {
    console.error("Rate limiter unavailable:", err);
    return 0;
  }
}
