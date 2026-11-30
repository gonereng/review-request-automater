import { randomBytes } from "node:crypto";
import { Query } from "node-appwrite";
import { NotFoundError, type BusinessScope } from "@/lib/appwrite/scope";
import { TABLES } from "@/lib/appwrite/server";
import { API_KEY_PREFIX, hashApiKey } from "./api-key-format";

/** Creates a key, stores only its hash, and returns the plaintext once. */
export async function createApiKey(scope: BusinessScope, name: string) {
  const key = API_KEY_PREFIX + randomBytes(24).toString("base64url");
  await scope.create(TABLES.apiKeys, {
    name,
    keyHash: hashApiKey(key),
    displayPrefix: key.slice(0, API_KEY_PREFIX.length + 4),
    revoked: false,
  });
  return key;
}

export interface ApiKeyInfo {
  id: string;
  name: string;
  displayPrefix: string;
  createdAt: Date;
  lastUsedAt: Date | null;
}

export async function listApiKeys(scope: BusinessScope): Promise<ApiKeyInfo[]> {
  const res = await scope.list(TABLES.apiKeys, [Query.equal("revoked", false), Query.orderDesc("$createdAt"), Query.limit(100)]);
  return res.rows.map((r) => ({
    id: r.$id,
    name: r.name,
    displayPrefix: r.displayPrefix,
    createdAt: new Date(r.$createdAt),
    lastUsedAt: r.lastUsedAt ? new Date(r.lastUsedAt) : null,
  }));
}

/** Revokes one of this business's keys; another business's key ID is "not found". */
export async function revokeApiKey(scope: BusinessScope, keyId: string): Promise<boolean> {
  try {
    await scope.update(TABLES.apiKeys, keyId, { revoked: true });
    return true;
  } catch (err) {
    if (err instanceof NotFoundError) return false;
    throw err;
  }
}
