import { describe, expect, it, vi } from "vitest";
import { AppwriteException, type TablesDB } from "node-appwrite";
import { BusinessScope } from "@/lib/appwrite/scope";
import { TABLES } from "@/lib/appwrite/server";
import type { Business } from "@/lib/intake/types";
import { confirmsDeletion, deleteAccount } from "./delete";

/** Tables as plain arrays; deleteRows honours the businessId filter and a batch size, like Appwrite. */
function fakeDb(batch = 2) {
  const tables: Record<string, { $id: string; businessId?: string }[]> = {
    [TABLES.reviewRequests]: [
      { $id: "r1", businessId: "biz_A" },
      { $id: "r2", businessId: "biz_A" },
      { $id: "r3", businessId: "biz_A" },
      { $id: "r9", businessId: "biz_B" },
    ],
    [TABLES.apiKeys]: [{ $id: "k1", businessId: "biz_A" }, { $id: "k9", businessId: "biz_B" }],
    [TABLES.optOuts]: [{ $id: "o1", businessId: "biz_A" }],
    [TABLES.businesses]: [{ $id: "biz_A" }, { $id: "biz_B" }],
  };
  const calls: string[] = [];
  const db = {
    async deleteRows({ tableId, queries }: { tableId: string; queries: string[] }) {
      const biz = JSON.parse(queries[0]).values[0];
      const mine = tables[tableId].filter((r) => r.businessId === biz).slice(0, batch);
      tables[tableId] = tables[tableId].filter((r) => !mine.includes(r));
      calls.push(`deleteRows ${tableId} (${mine.length})`);
      return { rows: mine, total: mine.length };
    },
    async deleteRow({ tableId, rowId }: { tableId: string; rowId: string }) {
      const before = tables[tableId].length;
      tables[tableId] = tables[tableId].filter((r) => r.$id !== rowId);
      if (tables[tableId].length === before) throw new AppwriteException("not found", 404);
      calls.push(`deleteRow ${tableId}/${rowId}`);
      return {};
    },
  };
  return { db: db as unknown as TablesDB, tables, calls };
}

const business = { id: "biz_A", name: "Joe's Plumbing", stripeSubscriptionId: "sub_1", subscriptionStatus: "active" } as Business;

describe("deleteAccount", () => {
  it("cancels billing first, then deletes only this business's data, then the login", async () => {
    const { db, tables, calls } = fakeDb();
    const order: string[] = [];
    const summary = await deleteAccount({
      scope: new BusinessScope(db, "biz_A"),
      business,
      userId: "user_A",
      cancelSubscription: async () => void order.push("cancel"),
      deleteUser: async (id) => void order.push(`deleteUser ${id}`),
    });
    expect(summary).toEqual({ reviewRequests: 3, apiKeys: 1, optOuts: 1 });
    expect(order).toEqual(["cancel", "deleteUser user_A"]);
    // biz_B untouched; biz_A gone everywhere
    expect(tables[TABLES.reviewRequests].map((r) => r.$id)).toEqual(["r9"]);
    expect(tables[TABLES.apiKeys].map((r) => r.$id)).toEqual(["k9"]);
    expect(tables[TABLES.businesses].map((r) => r.$id)).toEqual(["biz_B"]);
    // batching: 3 requests with batch size 2 → two deleting calls plus one empty check
    expect(calls.filter((c) => c.startsWith(`deleteRows ${TABLES.reviewRequests}`))).toHaveLength(3);
  });

  it("deletes nothing if the subscription can't be cancelled", async () => {
    const { db, tables } = fakeDb();
    const deleteUser = vi.fn();
    await expect(
      deleteAccount({
        scope: new BusinessScope(db, "biz_A"),
        business,
        userId: "user_A",
        cancelSubscription: async () => Promise.reject(new Error("Stripe down")),
        deleteUser,
      }),
    ).rejects.toThrow("Stripe down");
    expect(tables[TABLES.reviewRequests]).toHaveLength(4);
    expect(tables[TABLES.businesses]).toHaveLength(2);
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it("can be re-run after a partial failure", async () => {
    const { db, tables } = fakeDb();
    const deps = { scope: new BusinessScope(db, "biz_A"), business, userId: "user_A", cancelSubscription: async () => {} };
    await expect(deleteAccount({ ...deps, deleteUser: async () => Promise.reject(new Error("Appwrite hiccup")) })).rejects.toThrow();
    await expect(deleteAccount({ ...deps, deleteUser: async () => {} })).resolves.toEqual({ reviewRequests: 0, apiKeys: 0, optOuts: 0 });
    expect(tables[TABLES.businesses].map((r) => r.$id)).toEqual(["biz_B"]);
  });

  it("refuses a scope for another business", async () => {
    const { db } = fakeDb();
    await expect(
      deleteAccount({ scope: new BusinessScope(db, "biz_B"), business, userId: "u", cancelSubscription: async () => {}, deleteUser: async () => {} }),
    ).rejects.toThrow("Business mismatch");
  });
});

describe("confirmsDeletion", () => {
  it("needs the business name, ignoring case and outer spaces", () => {
    expect(confirmsDeletion("  joe's plumbing ", "Joe's Plumbing")).toBe(true);
    expect(confirmsDeletion("Joe", "Joe's Plumbing")).toBe(false);
    expect(confirmsDeletion("", "")).toBe(false);
  });
});
