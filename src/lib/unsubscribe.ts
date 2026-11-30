import { addOptOut } from "@/lib/appwrite/repo";
import { BusinessScope } from "@/lib/appwrite/scope";
import { adminTables } from "@/lib/appwrite/server";
import { findRequestByToken } from "@/lib/appwrite/system";

/** Adds the request's email address to its business's opt-out list. Returns false for unknown tokens. */
export async function unsubscribeByToken(token: string): Promise<boolean> {
  const db = adminTables();
  const req = await findRequestByToken(db, token);
  if (!req?.email) return false;
  await addOptOut(new BusinessScope(db, req.businessId), "email", req.email, "email_unsubscribe");
  return true;
}
