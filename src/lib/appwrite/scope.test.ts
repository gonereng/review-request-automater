import { describe, expect, it } from "vitest";
import { AppwriteException, Query, type TablesDB } from "node-appwrite";
import { BusinessScope, NotFoundError } from "./scope";
import { TABLES } from "./server";

/** In-memory stand-in for the TablesDB calls BusinessScope makes. */
function fakeDb() {
  const rows = new Map<string, Record<string, unknown>>([
    ["key_mine", { $id: "key_mine", businessId: "biz_A", name: "mine" }],
    ["key_theirs", { $id: "key_theirs", businessId: "biz_B", name: "theirs" }],
    ["biz_A", { $id: "biz_A", name: "A", ownerUserId: "user_A" }],
  ]);
  const calls: { method: string; args: Record<string, unknown> }[] = [];
  const db = {
    async listRows(args: { queries: string[] }) {
      calls.push({ method: "listRows", args });
      return { rows: [], total: 0 };
    },
    async getRow(args: { rowId: string }) {
      const row = rows.get(args.rowId);
      if (!row) throw new AppwriteException("not found", 404);
      return { $createdAt: "2026-01-01T00:00:00Z", ...row };
    },
    async createRow(args: { rowId: string; data: Record<string, unknown> }) {
      calls.push({ method: "createRow", args });
      return { $id: args.rowId, ...args.data };
    },
    async updateRow(args: { rowId: string; data: Record<string, unknown> }) {
      calls.push({ method: "updateRow", args });
      const row = { ...rows.get(args.rowId), ...args.data };
      rows.set(args.rowId, row);
      return { $createdAt: "2026-01-01T00:00:00Z", ...row };
    },
  };
  return { db: db as unknown as TablesDB, calls, rows };
}

describe("BusinessScope", () => {
  it("always filters lists by its business", async () => {
    const { db, calls } = fakeDb();
    await new BusinessScope(db, "biz_A").list(TABLES.apiKeys, [Query.limit(5)]);
    expect(calls[0].args.queries).toEqual([Query.equal("businessId", "biz_A"), Query.limit(5)]);
  });

  it("can't be talked into another business by an extra filter", async () => {
    const { db, calls } = fakeDb();
    await new BusinessScope(db, "biz_A").list(TABLES.apiKeys, [Query.equal("businessId", "biz_B")]);
    // Both conditions apply (AND), so this returns nothing rather than biz_B's rows.
    expect(calls[0].args.queries).toContain(Query.equal("businessId", "biz_A"));
  });

  it("hides and refuses to change another business's rows", async () => {
    const { db, rows } = fakeDb();
    const scope = new BusinessScope(db, "biz_A");
    expect(await scope.get(TABLES.apiKeys, "key_theirs")).toBeNull();
    expect((await scope.get(TABLES.apiKeys, "key_mine"))?.name).toBe("mine");
    await expect(scope.update(TABLES.apiKeys, "key_theirs", { revoked: true })).rejects.toBeInstanceOf(NotFoundError);
    expect(rows.get("key_theirs")?.revoked).toBeUndefined();
  });

  it("stamps its own business on new rows, whatever the data says", async () => {
    const { db, calls } = fakeDb();
    await new BusinessScope(db, "biz_A").create(TABLES.apiKeys, { name: "x", businessId: "biz_B" });
    expect((calls[0].args.data as Record<string, unknown>).businessId).toBe("biz_A");
  });

  it("won't move rows or change who owns the business", async () => {
    const { db } = fakeDb();
    const scope = new BusinessScope(db, "biz_A");
    await expect(scope.update(TABLES.apiKeys, "key_mine", { businessId: "biz_B" })).rejects.toThrow(/can't be changed/);
    await expect(scope.updateBusiness({ ownerUserId: "attacker" } as never)).rejects.toThrow(/can't be changed/);
    expect((await scope.updateBusiness({ name: "New name" })).name).toBe("New name");
  });

  it("requires a business ID", () => {
    expect(() => new BusinessScope(fakeDb().db, "")).toThrow();
  });
});
