import { Query, type TablesDB } from "node-appwrite";
import { DB_ID, TABLES } from "@/lib/appwrite/server";
import type { StatRow } from "./compute";

const PAGE = 1000;
/** Safety cap. A local business sends far fewer; beyond this, pre-aggregated daily counters are the next step. */
export const MAX_STAT_ROWS = 50_000;

/**
 * Loads every request created since `since`, with only the columns the dashboard needs.
 * Appwrite has no GROUP BY, so aggregation happens in computeStats().
 */
export async function loadStatRows(db: TablesDB, businessId: string, since: Date): Promise<{ rows: StatRow[]; truncated: boolean }> {
  const rows: StatRow[] = [];
  let cursor: string | undefined;
  while (rows.length < MAX_STAT_ROWS) {
    const res = await db.listRows({
      databaseId: DB_ID,
      tableId: TABLES.reviewRequests,
      queries: [
        Query.equal("businessId", businessId),
        Query.greaterThanEqual("$createdAt", since.toISOString()),
        Query.select(["$id", "$createdAt", "status", "skipReason", "channel", "source", "staffName", "serviceType", "sentAt", "clickedAt"]),
        Query.orderAsc("$id"),
        Query.limit(PAGE),
        ...(cursor ? [Query.cursorAfter(cursor)] : []),
      ],
      total: false,
    });
    for (const r of res.rows) {
      rows.push({
        createdAt: new Date(r.$createdAt),
        status: r.status,
        skipReason: r.skipReason ?? null,
        channel: r.channel ?? null,
        source: r.source,
        staffName: r.staffName ?? null,
        serviceType: r.serviceType ?? null,
        sentAt: r.sentAt ? new Date(r.sentAt) : null,
        clickedAt: r.clickedAt ? new Date(r.clickedAt) : null,
      });
    }
    if (res.rows.length < PAGE) return { rows, truncated: false };
    cursor = res.rows[res.rows.length - 1].$id;
  }
  return { rows, truncated: true };
}
