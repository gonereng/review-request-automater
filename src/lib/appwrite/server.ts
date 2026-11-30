import { Client, TablesDB } from "node-appwrite";

export const DB_ID = process.env.APPWRITE_DATABASE_ID ?? "reviews";
export const TABLES = {
  businesses: "businesses",
  apiKeys: "api_keys",
  reviewRequests: "review_requests",
  optOuts: "opt_outs",
  locks: "locks",
  rateLimits: "rate_limits",
} as const;

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name} (see .env.example)`);
  return v;
}

export function createTables(cfg: { endpoint: string; projectId: string; apiKey: string }): TablesDB {
  return new TablesDB(new Client().setEndpoint(cfg.endpoint).setProject(cfg.projectId).setKey(cfg.apiKey));
}

/** Server-side admin client (API key). Never import this from client components. */
export function adminTables(): TablesDB {
  return createTables({
    endpoint: required("APPWRITE_ENDPOINT"),
    projectId: required("APPWRITE_PROJECT_ID"),
    apiKey: required("APPWRITE_API_KEY"),
  });
}
