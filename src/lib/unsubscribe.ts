import { adminTables } from "@/lib/appwrite/server";
import { addOptOut, findRequestByToken } from "@/lib/appwrite/repo";

/** Adds the request's email address to the business's opt-out list. Returns false for unknown tokens. */
export async function unsubscribeByToken(token: string): Promise<boolean> {
  const db = adminTables();
  const req = await findRequestByToken(db, token);
  if (!req?.email) return false;
  await addOptOut(db, req.businessId, "email", req.email, "email_unsubscribe");
  return true;
}
