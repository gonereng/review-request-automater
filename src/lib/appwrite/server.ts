import { Client, TablesDB } from "node-appwrite";

export const DB_ID = process.env.APPWRITE_DATABASE_ID ?? "reviews";
export const TABLES = {
  businesses: "businesses",
  apiKeys: "api_keys",
  reviewRequests: "review_requests",
} as const;

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name} (see .env.example)`);
  return v;
}

/** Server-side admin client (API key). Never import this from client components. */
export function adminTables(): TablesDB {
  const client = new Client()
    .setEndpoint(required("APPWRITE_ENDPOINT"))
    .setProject(required("APPWRITE_PROJECT_ID"))
    .setKey(required("APPWRITE_API_KEY"));
  return new TablesDB(client);
}
