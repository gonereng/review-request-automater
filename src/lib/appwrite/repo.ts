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
