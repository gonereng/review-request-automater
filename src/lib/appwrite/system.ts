/**
 * Cross-business lookups: finding *which* business a login, API key, review link or Stripe
 * customer belongs to. Everything here deliberately works across all businesses, so it may
 * only be used where that's the point (sign-in, onboarding, public links, webhooks, the
 * scheduled sender). Once the business is known, use a BusinessScope.
 * The data-access test limits which files may import this module.
 */
import { AppwriteException, ID, Query, type TablesDB } from "node-appwrite";
import { hashApiKey, API_KEY_PREFIX } from "@/lib/auth/api-key-format";
import type { Business, ReviewRequest } from "@/lib/intake/types";
import { businessData, rowToBusiness, rowToReviewRequest, type NewBusiness } from "./mappers";
import { DB_ID, TABLES } from "./server";

export async function getBusinessById(db: TablesDB, id: string): Promise<Business | null> {
  try {
    return rowToBusiness(await db.getRow({ databaseId: DB_ID, tableId: TABLES.businesses, rowId: id }));
  } catch (err) {
    if (err instanceof AppwriteException && err.code === 404) return null;
    throw err;
  }
}

export async function getBusinessByOwner(db: TablesDB, userId: string): Promise<Business | null> {
  const res = await db.listRows({
    databaseId: DB_ID,
    tableId: TABLES.businesses,
    queries: [Query.equal("ownerUserId", userId), Query.limit(1)],
  });
  return res.rows[0] ? rowToBusiness(res.rows[0]) : null;
}

/** One business per owner for now; the unique index on ownerUserId makes double-submits safe. */
export async function createBusiness(db: TablesDB, ownerUserId: string, data: NewBusiness): Promise<Business> {
  try {
    const row = await db.createRow({ databaseId: DB_ID, tableId: TABLES.businesses, rowId: ID.unique(), data: { ...businessData(data), ownerUserId } });
    return rowToBusiness(row);
  } catch (err) {
    if (err instanceof AppwriteException && err.code === 409) {
      const existing = await getBusinessByOwner(db, ownerUserId);
      if (existing) return existing;
    }
    throw err;
  }
}

export async function getBusinessByStripeCustomer(db: TablesDB, customerId: string): Promise<Business | null> {
  const res = await db.listRows({
    databaseId: DB_ID,
    tableId: TABLES.businesses,
    queries: [Query.equal("stripeCustomerId", customerId), Query.limit(1)],
  });
  return res.rows[0] ? rowToBusiness(res.rows[0]) : null;
}

/** The review widget's public embed key → its business. */
export async function getBusinessByWidgetKey(db: TablesDB, key: string): Promise<Business | null> {
  if (!/^[A-Za-z0-9_-]{22}$/.test(key)) return null;
  const res = await db.listRows({
    databaseId: DB_ID,
    tableId: TABLES.businesses,
    queries: [Query.equal("widgetKey", key), Query.limit(1)],
  });
  return res.rows[0] ? rowToBusiness(res.rows[0]) : null;
}

/** Public review/unsubscribe links carry a random token; this finds the request behind it. */
export async function findRequestByToken(db: TablesDB, token: string): Promise<ReviewRequest | null> {
  if (!/^[A-Za-z0-9_-]{6,32}$/.test(token)) return null;
  const res = await db.listRows({
    databaseId: DB_ID,
    tableId: TABLES.reviewRequests,
    queries: [Query.equal("linkToken", token), Query.limit(1)],
  });
  return res.rows[0] ? rowToReviewRequest(res.rows[0]) : null;
}

/** Resolves `Authorization: Bearer rra_live_…` to a business ID, or null. */
export async function businessIdForApiKey(db: TablesDB, authHeader: string | null): Promise<string | null> {
  const key = authHeader?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!key?.startsWith(API_KEY_PREFIX)) return null;
  const res = await db.listRows({
    databaseId: DB_ID,
    tableId: TABLES.apiKeys,
    queries: [Query.equal("keyHash", hashApiKey(key)), Query.equal("revoked", false), Query.limit(1)],
  });
  const row = res.rows[0];
  if (!row) return null;
  // Best effort; don't fail the request if this write fails.
  db.updateRow({ databaseId: DB_ID, tableId: TABLES.apiKeys, rowId: row.$id, data: { lastUsedAt: new Date().toISOString() } }).catch(() => {});
  return row.businessId as string;
}
