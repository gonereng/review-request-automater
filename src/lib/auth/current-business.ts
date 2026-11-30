import { redirect } from "next/navigation";
import { adminTables } from "@/lib/appwrite/server";
import { getBusinessByOwner } from "@/lib/appwrite/repo";
import { requireUser } from "./session";

/**
 * The signed-in user's business. Redirects to /login without a session and to /onboarding
 * when the user hasn't created a business yet. Every dashboard page and action goes through
 * this, so a user can only ever read or change their own business's data.
 */
export async function getCurrentBusiness() {
  const user = await requireUser();
  const business = await getBusinessByOwner(adminTables(), user.$id);
  if (!business) redirect("/onboarding");
  return business;
}
