import { AppwriteException, Query, type TablesDB } from "node-appwrite";
import type { Business, Channel } from "@/lib/intake/types";
import type { RequestPatch, SenderStore } from "@/lib/sender/types";
import { rowToReviewRequest } from "./mappers";
import { addOptOut, countSentSince, optedOut } from "./repo";
import { BusinessScope } from "./scope";
import { getBusinessById } from "./system";
import { DB_ID, TABLES } from "./server";

const iso = (d: Date | null | undefined) => (d === undefined ? undefined : d === null ? null : d.toISOString());

/**
 * System job: the sender works across all businesses (it picks up whatever is due), so it uses
 * the tables directly for its own bookkeeping. Anything about one business's data goes through
 * a BusinessScope for that business.
 */
export class AppwriteSenderStore implements SenderStore {
  constructor(private db: TablesDB) {}

  /** Lock = a row with a fixed ID. Creating it fails with 409 while someone else holds it. */
  async acquireLock(name: string, ttlMs: number, now: Date) {
    const data = { expiresAt: new Date(now.getTime() + ttlMs).toISOString() };
    try {
      await this.db.createRow({ databaseId: DB_ID, tableId: TABLES.locks, rowId: name, data });
      return true;
    } catch (err) {
      if (!(err instanceof AppwriteException && err.code === 409)) throw err;
    }
    // Held — take it over only if the holder died without releasing it.
    const existing = await this.db.getRow({ databaseId: DB_ID, tableId: TABLES.locks, rowId: name });
    if (new Date(existing.expiresAt) > now) return false;
    await this.releaseLock(name);
    try {
      await this.db.createRow({ databaseId: DB_ID, tableId: TABLES.locks, rowId: name, data });
      return true;
    } catch (err) {
      if (err instanceof AppwriteException && err.code === 409) return false; // another run won the race
      throw err;
    }
  }

  async releaseLock(name: string) {
    try {
      await this.db.deleteRow({ databaseId: DB_ID, tableId: TABLES.locks, rowId: name });
    } catch (err) {
      if (!(err instanceof AppwriteException && err.code === 404)) throw err;
    }
  }

  async listDue(now: Date, limit: number) {
    const res = await this.db.listRows({
      databaseId: DB_ID,
      tableId: TABLES.reviewRequests,
      queries: [
        Query.equal("status", "pending"),
        Query.lessThanEqual("sendAt", now.toISOString()),
        Query.orderAsc("sendAt"),
        Query.limit(limit),
      ],
    });
    return res.rows.map(rowToReviewRequest);
  }

  async listStuckSending(before: Date, limit: number) {
    const res = await this.db.listRows({
      databaseId: DB_ID,
      tableId: TABLES.reviewRequests,
      queries: [Query.equal("status", "sending"), Query.lessThan("$updatedAt", before.toISOString()), Query.limit(limit)],
    });
    return res.rows.map(rowToReviewRequest);
  }

  countSentSince(businessId: string, since: Date) {
    return countSentSince(new BusinessScope(this.db, businessId), since);
  }

  getBusiness(id: string): Promise<Business | null> {
    return getBusinessById(this.db, id);
  }

  optedOut(businessId: string, addresses: string[]) {
    return optedOut(new BusinessScope(this.db, businessId), addresses);
  }

  addOptOut(businessId: string, channel: Channel, address: string, source: string) {
    return addOptOut(new BusinessScope(this.db, businessId), channel, address, source);
  }

  async updateRequest(id: string, patch: RequestPatch) {
    const { sendAt, sentAt, ...rest } = patch;
    const data: Record<string, unknown> = { ...rest };
    if (sendAt !== undefined) data.sendAt = iso(sendAt);
    if (sentAt !== undefined) data.sentAt = iso(sentAt);
    try {
      await this.db.updateRow({ databaseId: DB_ID, tableId: TABLES.reviewRequests, rowId: id, data });
      return true;
    } catch (err) {
      if (err instanceof AppwriteException && err.code === 404) return false; // removed by the owner
      throw err;
    }
  }
}
