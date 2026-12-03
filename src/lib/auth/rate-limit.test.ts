import { describe, expect, it, vi } from "vitest";
import { AppwriteException, type TablesDB } from "node-appwrite";
import { AppwriteRateLimitStore } from "@/lib/appwrite/rate-limit-store";
import { checkRateLimits, MemoryRateLimitStore, peekCount } from "./rate-limit";

const t0 = 1_700_000_000_000 - (1_700_000_000_000 % 60_000); // start of a minute

describe("checkRateLimits", () => {
  it("blocks after the limit and resets with the next window", async () => {
    const store = new MemoryRateLimitStore();
    const check = (now: number) => checkRateLimits([{ key: "k", limit: 3, windowMs: 60_000 }], { store, now });
    for (let i = 0; i < 3; i++) expect((await check(t0 + i)).ok).toBe(true);
    expect(await check(t0 + 10_000)).toEqual({ ok: false, retryAfterMs: 50_000 });
    expect((await check(t0 + 60_000)).ok).toBe(true);
  });

  it("requires every key to be under its limit", async () => {
    const store = new MemoryRateLimitStore();
    const checks = (email: string) => [
      { key: "ip:1", limit: 30, windowMs: 60_000 },
      { key: `email:${email}`, limit: 2, windowMs: 60_000 },
    ];
    await checkRateLimits(checks("a"), { store, now: t0 });
    await checkRateLimits(checks("a"), { store, now: t0 });
    expect((await checkRateLimits(checks("a"), { store, now: t0 })).ok).toBe(false);
    expect((await checkRateLimits(checks("b"), { store, now: t0 })).ok).toBe(true);
  });

  it("supports explicit windows such as calendar months", async () => {
    const store = new MemoryRateLimitStore();
    const jan = { start: Date.UTC(2027, 0, 1), end: Date.UTC(2027, 1, 1) };
    const feb = { start: Date.UTC(2027, 1, 1), end: Date.UTC(2027, 2, 1) };
    const check = (window: typeof jan, now: number) => checkRateLimits([{ key: "m", limit: 2, window }], { store, now });
    expect((await check(jan, jan.start + 1)).ok).toBe(true);
    expect((await check(jan, jan.end - 1)).ok).toBe(true);
    expect(await check(jan, jan.end - 1000)).toEqual({ ok: false, retryAfterMs: 1000 });
    expect((await check(feb, feb.start)).ok).toBe(true);
    expect(await peekCount("m", jan, { store })).toBe(3);
    expect(await peekCount("m", feb, { store })).toBe(1);
  });

  it("fails open when the store is down", async () => {
    const store = { hit: async () => Promise.reject(new Error("down")), peek: async () => 0 };
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await checkRateLimits([{ key: "k", limit: 1, windowMs: 1000 }], { store, now: t0 })).toEqual({ ok: true, retryAfterMs: 0 });
    spy.mockRestore();
  });
});

/** Minimal fake of the TablesDB calls the store uses, with Appwrite's error codes. */
function fakeDb() {
  const rows = new Map<string, { count: number; expiresAt: string }>();
  const db = {
    rows,
    async incrementRowColumn({ rowId }: { rowId: string }) {
      await Promise.resolve(); // interleave like real network calls
      const row = rows.get(rowId);
      if (!row) throw new AppwriteException("Row not found", 404, "row_not_found");
      row.count++;
      return { $id: rowId, ...row };
    },
    async createRow({ rowId, data }: { rowId: string; data: { count: number; expiresAt: string } }) {
      await Promise.resolve();
      if (rows.has(rowId)) throw new AppwriteException("Row exists", 409, "row_already_exists");
      rows.set(rowId, { ...data });
      return { $id: rowId, ...data };
    },
  };
  return db;
}

describe("AppwriteRateLimitStore", () => {
  it("counts atomically across concurrent requests, including the create race", async () => {
    const db = fakeDb();
    const store = new AppwriteRateLimitStore(db as unknown as TablesDB);
    const results = await Promise.all(
      Array.from({ length: 20 }, () => checkRateLimits([{ key: "signin:email:a@x.com", limit: 8, windowMs: 900_000 }], { store, now: t0 })),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(8);
    expect([...db.rows.values()][0].count).toBe(20);
  });

  it("stores only a hash of the key, with an expiry", async () => {
    const db = fakeDb();
    await new AppwriteRateLimitStore(db as unknown as TablesDB).hit("signin:email:a@x.com", { start: t0, end: t0 + 60_000 });
    const [[id, row]] = [...db.rows];
    expect(id).toMatch(/^[0-9a-f]{36}$/);
    expect(id).not.toContain("a@x.com");
    expect(new Date(row.expiresAt).getTime()).toBeGreaterThan(t0 + 60_000);
  });
});
