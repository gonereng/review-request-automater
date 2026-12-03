import { createHash } from "node:crypto";
import { AppwriteException, Query, type TablesDB } from "node-appwrite";
import type { RateLimitStore, Window } from "@/lib/auth/rate-limit";
import { DB_ID, TABLES } from "./server";

/** Grace period before expired counters are deleted. */
const KEEP_MS = 60 * 60_000;

/**
 * One row per (key, window). The row ID is a hash, so emails and IPs in keys aren't stored.
 * `incrementRowColumn` is atomic and returns the new value, so concurrent requests on different
 * servers each get a distinct count — no read-then-write race.
 */
// Same ID scheme as before explicit windows existed, so counters in flight keep counting.
const rowIdFor = (key: string, w: Window) => createHash("sha256").update(`${key}|${w.end - w.start}|${w.start}`).digest("hex").slice(0, 36);

export class AppwriteRateLimitStore implements RateLimitStore {
  constructor(private db: TablesDB) {}

  async peek(key: string, window: Window) {
    try {
      const row = await this.db.getRow({ databaseId: DB_ID, tableId: TABLES.rateLimits, rowId: rowIdFor(key, window) });
      return Number(row.count) || 0;
    } catch (err) {
      if (err instanceof AppwriteException && err.code === 404) return 0;
      throw err;
    }
  }

  async hit(key: string, window: Window) {
    const resetAt = window.end;
    const rowId = rowIdFor(key, window);

    const increment = async () => {
      const row = await this.db.incrementRowColumn({ databaseId: DB_ID, tableId: TABLES.rateLimits, rowId, column: "count", value: 1 });
      return { count: row.count as number, resetAt };
    };

    try {
      return await increment();
    } catch (err) {
      if (!(err instanceof AppwriteException && err.code === 404)) throw err;
    }
    // First hit in this window: create the counter. If another request created it a moment
    // earlier we get 409 and increment that row instead.
    try {
      await this.db.createRow({
        databaseId: DB_ID,
        tableId: TABLES.rateLimits,
        rowId,
        data: { count: 1, expiresAt: new Date(resetAt + KEEP_MS).toISOString() },
      });
      return { count: 1, resetAt };
    } catch (err) {
      if (err instanceof AppwriteException && err.code === 409) return increment();
      throw err;
    }
  }
}

/** Deletes expired counters. Called by the scheduled send-due function. */
export async function purgeExpiredRateLimits(db: TablesDB, now = new Date()): Promise<number> {
  const res = await db.deleteRows({
    databaseId: DB_ID,
    tableId: TABLES.rateLimits,
    queries: [Query.lessThan("expiresAt", now.toISOString()), Query.limit(1000)],
  });
  return res.total;
}
