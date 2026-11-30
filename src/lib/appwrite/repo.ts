import { createHash } from "node:crypto";
import { AppwriteException, ID, Query, type Models, type TablesDB } from "node-appwrite";
import {
  DuplicateKeyError,
  type Business,
  type IntakeRepo,
  type NewReviewRequest,
  type ReviewRequest,
} from "@/lib/intake/types";
import { DB_ID, TABLES } from "./server";

type Row = Models.DefaultRow;

const toDate = (v: unknown) => (v ? new Date(v as string) : null);

export function rowToReviewRequest(row: Row): ReviewRequest {
  return {
    id: row.$id,
    businessId: row.businessId,
    source: row.source,
    externalId: row.externalId ?? null,
    dedupeKey: row.dedupeKey,
    customerName: row.customerName,
    phone: row.phone ?? null,
    email: row.email ?? null,
    smsConsent: !!row.smsConsent,
    channel: row.channel ?? null,
    completedAt: new Date(row.completedAt),
    sendAt: toDate(row.sendAt),
    status: row.status,
    skipReason: row.skipReason ?? null,
    staffName: row.staffName ?? null,
    serviceType: row.serviceType ?? null,
    linkToken: row.linkToken,
    attempts: row.attempts ?? 0,
    sentAt: toDate(row.sentAt),
    clickedAt: toDate(row.clickedAt),
    providerMessageId: row.providerMessageId ?? null,
    error: row.error ?? null,
    createdAt: new Date(row.$createdAt),
  };
}

export function rowToBusiness(row: Row): Business {
  return {
    id: row.$id,
    name: row.name,
    googleReviewUrl: row.googleReviewUrl,
    timezone: row.timezone,
    country: row.country,
    delayHours: row.delayHours,
    sendWindowStart: row.sendWindowStart,
    sendWindowEnd: row.sendWindowEnd,
    cooldownDays: row.cooldownDays,
    smsEnabled: !!row.smsEnabled,
    emailEnabled: !!row.emailEnabled,
    smsTemplate: row.smsTemplate ?? null,
    emailSubject: row.emailSubject ?? null,
    emailBody: row.emailBody ?? null,
    createdAt: new Date(row.$createdAt),
    trialEndsAt: toDate(row.trialEndsAt),
    plan: row.plan ?? null,
    subscriptionStatus: row.subscriptionStatus ?? null,
    currentPeriodEnd: toDate(row.currentPeriodEnd),
    cancelAtPeriodEnd: !!row.cancelAtPeriodEnd,
    stripeCustomerId: row.stripeCustomerId ?? null,
    stripeSubscriptionId: row.stripeSubscriptionId ?? null,
  };
}

export class AppwriteIntakeRepo implements IntakeRepo {
  constructor(private db: TablesDB) {}

  async findByDedupeKey(businessId: string, dedupeKey: string) {
    const res = await this.db.listRows({
      databaseId: DB_ID,
      tableId: TABLES.reviewRequests,
      queries: [Query.equal("businessId", businessId), Query.equal("dedupeKey", dedupeKey), Query.limit(1)],
    });
    return res.rows[0] ? rowToReviewRequest(res.rows[0]) : null;
  }

  async findRecentForContact(businessId: string, contact: { phone: string | null; email: string | null }, since: Date) {
    const matchers = [
      ...(contact.phone ? [Query.equal("phone", contact.phone)] : []),
      ...(contact.email ? [Query.equal("email", contact.email)] : []),
    ];
    if (!matchers.length) return null;
    const res = await this.db.listRows({
      databaseId: DB_ID,
      tableId: TABLES.reviewRequests,
      queries: [
        Query.equal("businessId", businessId),
        matchers.length > 1 ? Query.or(matchers) : matchers[0],
        Query.equal("status", ["pending", "sent"]),
        Query.greaterThanEqual("$createdAt", since.toISOString()),
        Query.limit(1),
      ],
    });
    return res.rows[0] ? rowToReviewRequest(res.rows[0]) : null;
  }

  async optedOut(businessId: string, addresses: string[]) {
    return optedOut(this.db, businessId, addresses);
  }

  async create(data: NewReviewRequest) {
    try {
      const row = await this.db.createRow({
        databaseId: DB_ID,
        tableId: TABLES.reviewRequests,
        rowId: ID.unique(),
        data: {
          ...data,
          completedAt: data.completedAt.toISOString(),
          sendAt: data.sendAt?.toISOString() ?? null,
        },
      });
      return rowToReviewRequest(row);
    } catch (err) {
      // Unique index on dedupeKey → a concurrent request already created this event.
      if (err instanceof AppwriteException && err.code === 409) throw new DuplicateKeyError();
      throw err;
    }
  }
}

export async function optedOut(db: TablesDB, businessId: string, addresses: string[]): Promise<Set<string>> {
  if (!addresses.length) return new Set();
  const res = await db.listRows({
    databaseId: DB_ID,
    tableId: TABLES.optOuts,
    queries: [Query.equal("businessId", businessId), Query.equal("address", addresses), Query.limit(addresses.length)],
  });
  return new Set(res.rows.map((r) => r.address as string));
}

/** Row ID derived from business + address, so adding the same opt-out twice is a no-op. */
export async function addOptOut(db: TablesDB, businessId: string, channel: string, address: string, source: string) {
  const rowId = createHash("sha256").update(`${businessId}|${address}`).digest("hex").slice(0, 36);
  try {
    await db.createRow({ databaseId: DB_ID, tableId: TABLES.optOuts, rowId, data: { businessId, channel, address, source } });
  } catch (err) {
    if (!(err instanceof AppwriteException && err.code === 409)) throw err;
  }
}

export async function findRequestByToken(db: TablesDB, token: string): Promise<ReviewRequest | null> {
  if (!/^[A-Za-z0-9_-]{6,32}$/.test(token)) return null;
  const res = await db.listRows({
    databaseId: DB_ID,
    tableId: TABLES.reviewRequests,
    queries: [Query.equal("linkToken", token), Query.limit(1)],
  });
  return res.rows[0] ? rowToReviewRequest(res.rows[0]) : null;
}

export async function getBusinessByOwner(db: TablesDB, userId: string): Promise<Business | null> {
  const res = await db.listRows({
    databaseId: DB_ID,
    tableId: TABLES.businesses,
    queries: [Query.equal("ownerUserId", userId), Query.limit(1)],
  });
  return res.rows[0] ? rowToBusiness(res.rows[0]) : null;
}

export type NewBusiness = Omit<Business, "id" | "createdAt">;

/** Dates → ISO strings for Appwrite datetime columns. */
function businessData(patch: Partial<NewBusiness>): Record<string, unknown> {
  const data: Record<string, unknown> = { ...patch };
  for (const k of ["trialEndsAt", "currentPeriodEnd"] as const)
    if (patch[k] !== undefined) data[k] = patch[k] ? patch[k]!.toISOString() : null;
  return data;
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

export async function updateBusiness(db: TablesDB, id: string, patch: Partial<NewBusiness>): Promise<Business> {
  return rowToBusiness(await db.updateRow({ databaseId: DB_ID, tableId: TABLES.businesses, rowId: id, data: businessData(patch) }));
}

export async function getBusinessByStripeCustomer(db: TablesDB, customerId: string): Promise<Business | null> {
  const res = await db.listRows({
    databaseId: DB_ID,
    tableId: TABLES.businesses,
    queries: [Query.equal("stripeCustomerId", customerId), Query.limit(1)],
  });
  return res.rows[0] ? rowToBusiness(res.rows[0]) : null;
}

/** Review requests actually sent since `since` (for plan limits). */
export async function countSentSince(db: TablesDB, businessId: string, since: Date): Promise<number> {
  const res = await db.listRows({
    databaseId: DB_ID,
    tableId: TABLES.reviewRequests,
    queries: [
      Query.equal("businessId", businessId),
      Query.equal("status", "sent"),
      Query.greaterThanEqual("sentAt", since.toISOString()),
      Query.select(["$id"]),
      Query.limit(1),
    ],
    total: true,
  });
  return res.total;
}

export async function getBusiness(db: TablesDB, id: string): Promise<Business | null> {
  try {
    return rowToBusiness(await db.getRow({ databaseId: DB_ID, tableId: TABLES.businesses, rowId: id }));
  } catch (err) {
    if (err instanceof AppwriteException && err.code === 404) return null;
    throw err;
  }
}

export async function listRecentRequests(db: TablesDB, businessId: string, limit = 50): Promise<ReviewRequest[]> {
  const res = await db.listRows({
    databaseId: DB_ID,
    tableId: TABLES.reviewRequests,
    queries: [Query.equal("businessId", businessId), Query.orderDesc("$createdAt"), Query.limit(limit)],
  });
  return res.rows.map(rowToReviewRequest);
}
