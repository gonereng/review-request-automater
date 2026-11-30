import { createHash, randomBytes } from "node:crypto";
import { ID, Query, type TablesDB } from "node-appwrite";
import { DB_ID, TABLES } from "@/lib/appwrite/server";

const PREFIX = "rra_live_";

export const hashApiKey = (key: string) => createHash("sha256").update(key).digest("hex");

/** Creates a key, stores only its hash, and returns the plaintext once. */
export async function createApiKey(db: TablesDB, businessId: string, name: string) {
  const key = PREFIX + randomBytes(24).toString("base64url");
  await db.createRow({
    databaseId: DB_ID,
    tableId: TABLES.apiKeys,
    rowId: ID.unique(),
    data: { businessId, name, keyHash: hashApiKey(key), displayPrefix: key.slice(0, PREFIX.length + 4), revoked: false },
  });
  return key;
}

/** Resolves `Authorization: Bearer rra_live_…` to a business ID, or null. */
export async function businessIdForApiKey(db: TablesDB, authHeader: string | null): Promise<string | null> {
  const key = authHeader?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!key?.startsWith(PREFIX)) return null;
  const res = await db.listRows({
    databaseId: DB_ID,
    tableId: TABLES.apiKeys,
    queries: [Query.equal("keyHash", hashApiKey(key)), Query.equal("revoked", false), Query.limit(1)],
  });
  const row = res.rows[0];
  if (!row) return null;
  // Best effort; don't fail the request if this write fails.
  db.updateRow({ databaseId: DB_ID, tableId: TABLES.apiKeys, rowId: row.$id, data: { lastUsedAt: new Date().toISOString() } }).catch(
    () => {},
  );
  return row.businessId as string;
}

export interface ApiKeyInfo {
  id: string;
  name: string;
  displayPrefix: string;
  createdAt: Date;
  lastUsedAt: Date | null;
}

export async function listApiKeys(db: TablesDB, businessId: string): Promise<ApiKeyInfo[]> {
  const res = await db.listRows({
    databaseId: DB_ID,
    tableId: TABLES.apiKeys,
    queries: [Query.equal("businessId", businessId), Query.equal("revoked", false), Query.orderDesc("$createdAt"), Query.limit(100)],
  });
  return res.rows.map((r) => ({
    id: r.$id,
    name: r.name,
    displayPrefix: r.displayPrefix,
    createdAt: new Date(r.$createdAt),
    lastUsedAt: r.lastUsedAt ? new Date(r.lastUsedAt) : null,
  }));
}

/** Revokes a key, but only if it belongs to this business. */
export async function revokeApiKey(db: TablesDB, businessId: string, keyId: string): Promise<boolean> {
  const res = await db.listRows({
    databaseId: DB_ID,
    tableId: TABLES.apiKeys,
    queries: [Query.equal("$id", keyId), Query.equal("businessId", businessId), Query.limit(1)],
  });
  if (!res.rows[0]) return false;
  await db.updateRow({ databaseId: DB_ID, tableId: TABLES.apiKeys, rowId: keyId, data: { revoked: true } });
  return true;
}
