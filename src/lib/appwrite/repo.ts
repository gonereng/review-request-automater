import { createHash } from "node:crypto";
import { AppwriteException, Query } from "node-appwrite";
import { canRemoveRequest, DuplicateKeyError, type IntakeRepo, type NewReviewRequest, type ReviewRequest } from "@/lib/intake/types";
import { rowToReviewRequest } from "./mappers";
import { NotFoundError, type BusinessScope } from "./scope";
import { TABLES } from "./server";

/** Business data operations. All of them go through a BusinessScope — no raw table access here. */

export class AppwriteIntakeRepo implements IntakeRepo {
  constructor(private scope: BusinessScope) {}

  /** The intake pipeline passes business IDs around; refuse anything that isn't this scope's. */
  private check(businessId: string) {
    if (businessId !== this.scope.businessId) throw new Error("Business mismatch in intake repo");
  }

  async findByDedupeKey(businessId: string, dedupeKey: string) {
    this.check(businessId);
    const res = await this.scope.list(TABLES.reviewRequests, [Query.equal("dedupeKey", dedupeKey), Query.limit(1)]);
    return res.rows[0] ? rowToReviewRequest(res.rows[0]) : null;
  }

  async findRecentForContact(businessId: string, contact: { phone: string | null; email: string | null }, since: Date) {
    this.check(businessId);
    const matchers = [
      ...(contact.phone ? [Query.equal("phone", contact.phone)] : []),
      ...(contact.email ? [Query.equal("email", contact.email)] : []),
    ];
    if (!matchers.length) return null;
    const res = await this.scope.list(TABLES.reviewRequests, [
      matchers.length > 1 ? Query.or(matchers) : matchers[0],
      Query.equal("status", ["pending", "sent"]),
      Query.greaterThanEqual("$createdAt", since.toISOString()),
      Query.limit(1),
    ]);
    return res.rows[0] ? rowToReviewRequest(res.rows[0]) : null;
  }

  async optedOut(businessId: string, addresses: string[]) {
    this.check(businessId);
    return optedOut(this.scope, addresses);
  }

  async create(data: NewReviewRequest) {
    this.check(data.businessId);
    try {
      // scope.create stamps businessId itself.
      const row = await this.scope.create(TABLES.reviewRequests, {
        ...data,
        completedAt: data.completedAt.toISOString(),
        sendAt: data.sendAt?.toISOString() ?? null,
      });
      return rowToReviewRequest(row);
    } catch (err) {
      // Unique index on dedupeKey → a concurrent request already created this event.
      if (err instanceof AppwriteException && err.code === 409) throw new DuplicateKeyError();
      throw err;
    }
  }
}

export async function optedOut(scope: BusinessScope, addresses: string[]): Promise<Set<string>> {
  if (!addresses.length) return new Set();
  const res = await scope.list(TABLES.optOuts, [Query.equal("address", addresses), Query.limit(addresses.length)]);
  return new Set(res.rows.map((r) => r.address as string));
}

/** Row ID derived from business + address, so adding the same opt-out twice is a no-op. */
export async function addOptOut(scope: BusinessScope, channel: string, address: string, source: string) {
  const rowId = createHash("sha256").update(`${scope.businessId}|${address}`).digest("hex").slice(0, 36);
  try {
    await scope.create(TABLES.optOuts, { channel, address, source }, rowId);
  } catch (err) {
    if (!(err instanceof AppwriteException && err.code === 409)) throw err;
  }
}

/** Review requests actually sent since `since` (for plan limits). */
export async function countSentSince(scope: BusinessScope, since: Date): Promise<number> {
  const res = await scope.list(
    TABLES.reviewRequests,
    [Query.equal("status", "sent"), Query.greaterThanEqual("sentAt", since.toISOString()), Query.select(["$id"]), Query.limit(1)],
    { total: true },
  );
  return res.total;
}

export async function listRecentRequests(scope: BusinessScope, limit = 50): Promise<ReviewRequest[]> {
  const res = await scope.list(TABLES.reviewRequests, [Query.orderDesc("$createdAt"), Query.limit(limit)]);
  return res.rows.map(rowToReviewRequest);
}

/** Records the first click on a review link. */
export async function recordClick(scope: BusinessScope, requestId: string) {
  await scope.update(TABLES.reviewRequests, requestId, { clickedAt: new Date().toISOString() });
}

export type RemoveResult = "removed" | "not_found" | "already_sent";

/**
 * Removes a request that hasn't been sent. The sender double-checks before sending (its claim
 * step fails for a deleted row), so a removed request is never sent afterwards.
 */
export async function removeUnsentRequest(scope: BusinessScope, requestId: string): Promise<RemoveResult> {
  const row = await scope.get(TABLES.reviewRequests, requestId);
  if (!row) return "not_found";
  if (!canRemoveRequest(rowToReviewRequest(row).status)) return "already_sent";
  try {
    await scope.delete(TABLES.reviewRequests, requestId);
    return "removed";
  } catch (err) {
    if (err instanceof NotFoundError) return "not_found";
    throw err;
  }
}
