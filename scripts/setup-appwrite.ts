/**
 * Creates the database, tables, columns and indexes (idempotent), then a demo business + API key.
 * Usage: npm run setup:appwrite
 */
import { AppwriteException, ID, TablesDBIndexType, type TablesDB } from "node-appwrite";
import { adminTables, DB_ID, TABLES } from "../src/lib/appwrite/server";
import { createApiKey } from "../src/lib/auth/api-keys";
import { REQUEST_STATUSES, SKIP_REASONS } from "../src/lib/intake/types";

type Col =
  | { type: "string"; key: string; size: number; required?: boolean; default?: string }
  | { type: "int"; key: string; required?: boolean; min?: number; max?: number; default?: number }
  | { type: "bool"; key: string; required?: boolean; default?: boolean }
  | { type: "datetime"; key: string; required?: boolean }
  | { type: "enum"; key: string; elements: string[]; required?: boolean; default?: string };

type Idx = { key: string; type: TablesDBIndexType; columns: string[] };

const schema: Record<string, { name: string; columns: Col[]; indexes: Idx[] }> = {
  [TABLES.businesses]: {
    name: "Businesses",
    columns: [
      { type: "string", key: "name", size: 120, required: true },
      { type: "string", key: "googleReviewUrl", size: 500, required: true },
      { type: "string", key: "timezone", size: 64, required: true },
      { type: "string", key: "country", size: 2, required: true },
      { type: "int", key: "delayHours", min: 0, max: 720, default: 24 },
      { type: "int", key: "sendWindowStart", min: 0, max: 23, default: 9 },
      { type: "int", key: "sendWindowEnd", min: 1, max: 24, default: 20 },
      { type: "int", key: "cooldownDays", min: 0, max: 365, default: 90 },
      { type: "bool", key: "smsEnabled", default: false },
      { type: "bool", key: "emailEnabled", default: true },
      { type: "string", key: "ownerUserId", size: 36 },
    ],
    indexes: [{ key: "by_owner", type: TablesDBIndexType.Key, columns: ["ownerUserId"] }],
  },
  [TABLES.apiKeys]: {
    name: "API keys",
    columns: [
      { type: "string", key: "businessId", size: 36, required: true },
      { type: "string", key: "name", size: 80, required: true },
      { type: "string", key: "keyHash", size: 64, required: true },
      { type: "string", key: "displayPrefix", size: 20, required: true },
      { type: "bool", key: "revoked", default: false },
      { type: "datetime", key: "lastUsedAt" },
    ],
    indexes: [
      { key: "uniq_hash", type: TablesDBIndexType.Unique, columns: ["keyHash"] },
      { key: "by_business", type: TablesDBIndexType.Key, columns: ["businessId"] },
    ],
  },
  [TABLES.reviewRequests]: {
    name: "Review requests",
    columns: [
      { type: "string", key: "businessId", size: 36, required: true },
      { type: "enum", key: "source", elements: ["manual", "csv", "webhook"], required: true },
      { type: "string", key: "externalId", size: 100 },
      { type: "string", key: "dedupeKey", size: 64, required: true },
      { type: "string", key: "customerName", size: 120, required: true },
      { type: "string", key: "phone", size: 20 },
      { type: "string", key: "email", size: 254 },
      { type: "bool", key: "smsConsent", default: false },
      { type: "enum", key: "channel", elements: ["sms", "email"] },
      { type: "datetime", key: "completedAt", required: true },
      { type: "datetime", key: "sendAt" },
      { type: "enum", key: "status", elements: REQUEST_STATUSES, required: true },
      { type: "enum", key: "skipReason", elements: SKIP_REASONS },
      { type: "string", key: "staffName", size: 100 },
      { type: "string", key: "serviceType", size: 100 },
      { type: "string", key: "linkToken", size: 32 },
      // Filled in by the sender / click tracker:
      { type: "int", key: "attempts", min: 0, max: 100, default: 0 },
      { type: "datetime", key: "sentAt" },
      { type: "datetime", key: "clickedAt" },
      { type: "string", key: "providerMessageId", size: 64 },
      { type: "string", key: "error", size: 500 },
    ],
    indexes: [
      { key: "uniq_dedupe", type: TablesDBIndexType.Unique, columns: ["dedupeKey"] },
      { key: "by_business_phone", type: TablesDBIndexType.Key, columns: ["businessId", "phone"] },
      { key: "by_business_email", type: TablesDBIndexType.Key, columns: ["businessId", "email"] },
      { key: "due", type: TablesDBIndexType.Key, columns: ["status", "sendAt"] },
      { key: "stuck", type: TablesDBIndexType.Key, columns: ["status", "$updatedAt"] },
      { key: "uniq_link", type: TablesDBIndexType.Unique, columns: ["linkToken"] },
      { key: "by_business_created", type: TablesDBIndexType.Key, columns: ["businessId", "$createdAt"] },
    ],
  },
  [TABLES.optOuts]: {
    name: "Opt-outs",
    columns: [
      { type: "string", key: "businessId", size: 36, required: true },
      { type: "enum", key: "channel", elements: ["sms", "email"], required: true },
      { type: "string", key: "address", size: 254, required: true },
      { type: "string", key: "source", size: 40, required: true },
    ],
    indexes: [{ key: "by_business_address", type: TablesDBIndexType.Key, columns: ["businessId", "address"] }],
  },
  [TABLES.locks]: {
    name: "Locks",
    columns: [{ type: "datetime", key: "expiresAt", required: true }],
    indexes: [],
  },
};

const exists = (e: unknown) => e instanceof AppwriteException && e.code === 409;

async function ignoreExisting<T>(fn: () => Promise<T>) {
  try {
    return await fn();
  } catch (e) {
    if (!exists(e)) throw e;
  }
}

async function createColumn(db: TablesDB, tableId: string, c: Col) {
  const base = { databaseId: DB_ID, tableId, key: c.key, required: !!c.required };
  // Appwrite rejects defaults on required columns.
  const def = <T>(v: T | undefined) => (c.required ? undefined : v);
  switch (c.type) {
    case "string":
      return db.createStringColumn({ ...base, size: c.size, xdefault: def(c.default) });
    case "int":
      return db.createIntegerColumn({ ...base, min: c.min, max: c.max, xdefault: def(c.default) });
    case "bool":
      return db.createBooleanColumn({ ...base, xdefault: def(c.default) });
    case "datetime":
      return db.createDatetimeColumn(base);
    case "enum":
      return db.createEnumColumn({ ...base, elements: c.elements, xdefault: def(c.default) });
  }
}

async function waitForColumns(db: TablesDB, tableId: string) {
  for (let i = 0; i < 60; i++) {
    const { columns } = await db.listColumns({ databaseId: DB_ID, tableId });
    const pending = (columns as { status: string }[]).filter((c) => c.status !== "available");
    if (!pending.length) return;
    if (pending.some((c) => c.status === "failed")) throw new Error(`A column failed to build in ${tableId}`);
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`Timed out waiting for columns in ${tableId}`);
}

async function main() {
  const db = adminTables();
  await ignoreExisting(() => db.create({ databaseId: DB_ID, name: "Review Request Automator" }));

  for (const [tableId, t] of Object.entries(schema)) {
    console.log(`• ${tableId}`);
    // No client-side access: every read/write goes through our server with the admin key.
    await ignoreExisting(() => db.createTable({ databaseId: DB_ID, tableId, name: t.name, permissions: [] }));
    for (const c of t.columns) {
      const created = await ignoreExisting(() => createColumn(db, tableId, c));
      // Existing enum column: make sure newly added values are allowed (migration for older setups).
      if (!created && c.type === "enum")
        await db.updateEnumColumn({ databaseId: DB_ID, tableId, key: c.key, elements: c.elements, required: !!c.required, xdefault: null });
    }
    await waitForColumns(db, tableId);
    for (const i of t.indexes)
      await ignoreExisting(() => db.createIndex({ databaseId: DB_ID, tableId, key: i.key, type: i.type, columns: i.columns }));
  }

  if (process.env.DEV_BUSINESS_ID) {
    console.log(`\nDEV_BUSINESS_ID already set (${process.env.DEV_BUSINESS_ID}); skipping demo business.`);
    return;
  }

  const business = await db.createRow({
    databaseId: DB_ID,
    tableId: TABLES.businesses,
    rowId: ID.unique(),
    data: {
      name: "Demo Business",
      googleReviewUrl: "https://search.google.com/local/writereview?placeid=REPLACE_ME",
      timezone: process.env.DEMO_TIMEZONE ?? "America/New_York",
      country: process.env.DEMO_COUNTRY ?? "US",
      delayHours: 24,
      sendWindowStart: 9,
      sendWindowEnd: 20,
      cooldownDays: 90,
      smsEnabled: true,
      emailEnabled: true,
    },
  });
  const key = await createApiKey(db, business.$id, "Default");
  console.log(`\nDemo business created. Add to .env.local:\n\n  DEV_BUSINESS_ID=${business.$id}\n`);
  console.log(`Webhook API key (shown once):\n\n  ${key}\n`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
