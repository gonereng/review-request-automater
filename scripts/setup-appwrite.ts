/**
 * Creates the database, tables, columns and indexes. Safe to re-run: it also migrates older setups.
 * Usage: npm run setup:appwrite
 */
import { AppwriteException, TablesDBIndexType, type TablesDB } from "node-appwrite";
import { adminTables, DB_ID, TABLES } from "../src/lib/appwrite/server";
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
      { type: "string", key: "smsTemplate", size: 480 },
      { type: "string", key: "emailSubject", size: 150 },
      { type: "string", key: "emailBody", size: 2000 },
      // Billing (mirrored from Stripe by the webhook)
      { type: "datetime", key: "trialEndsAt" },
      { type: "enum", key: "plan", elements: ["starter", "pro"] },
      { type: "string", key: "subscriptionStatus", size: 32 },
      { type: "datetime", key: "currentPeriodEnd" },
      { type: "bool", key: "cancelAtPeriodEnd", default: false },
      { type: "string", key: "stripeCustomerId", size: 64 },
      { type: "string", key: "stripeSubscriptionId", size: 64 },
      { type: "string", key: "googlePlaceId", size: 512 },
      { type: "bool", key: "widgetEnabled", default: false },
      { type: "string", key: "widgetKey", size: 32 },
    ],
    indexes: [
      { key: "uniq_owner", type: TablesDBIndexType.Unique, columns: ["ownerUserId"] },
      { key: "by_stripe_customer", type: TablesDBIndexType.Key, columns: ["stripeCustomerId"] },
      { key: "by_widget_key", type: TablesDBIndexType.Key, columns: ["widgetKey"] },
    ],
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
      { key: "usage", type: TablesDBIndexType.Key, columns: ["businessId", "status", "sentAt"] },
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
  [TABLES.rateLimits]: {
    name: "Rate limits",
    columns: [
      { type: "int", key: "count", required: true, min: 0 },
      { type: "datetime", key: "expiresAt", required: true },
    ],
    indexes: [{ key: "by_expiry", type: TablesDBIndexType.Key, columns: ["expiresAt"] }],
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

  console.log("\nDone. Start the app, sign up, and create your business in onboarding.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
