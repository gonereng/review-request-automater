import { adminTables } from "@/lib/appwrite/server";
import { getBusiness } from "@/lib/appwrite/repo";

/**
 * TEMPORARY: resolves the dashboard's business from DEV_BUSINESS_ID.
 * Replace with Appwrite session auth (user → business membership) before going live.
 */
export async function getCurrentBusiness() {
  const id = process.env.DEV_BUSINESS_ID;
  if (!id) throw new Error("DEV_BUSINESS_ID is not set. Run `npm run setup:appwrite` and copy the printed ID into .env.local.");
  const business = await getBusiness(adminTables(), id);
  if (!business) throw new Error(`Business ${id} not found`);
  return business;
}
