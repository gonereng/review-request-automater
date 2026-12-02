import { NextResponse } from "next/server";
import { BusinessScope } from "@/lib/appwrite/scope";
import { adminTables } from "@/lib/appwrite/server";
import { businessIdForApiKey } from "@/lib/appwrite/system";

/**
 * GET /api/v1/me — which business an API key belongs to. Lets integrations (e.g. the n8n node)
 * check that a key works without creating anything.
 */
export async function GET(req: Request) {
  const db = adminTables();
  const businessId = await businessIdForApiKey(db, req.headers.get("authorization"));
  if (!businessId) return NextResponse.json({ error: "Missing or invalid API key" }, { status: 401 });
  const business = await new BusinessScope(db, businessId).getBusiness();
  if (!business) return NextResponse.json({ error: "API key's business no longer exists" }, { status: 401 });
  return NextResponse.json({ business: { name: business.name, timezone: business.timezone } });
}
