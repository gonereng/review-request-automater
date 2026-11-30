import { redirect } from "next/navigation";
import { cache } from "react";
import { BusinessScope } from "@/lib/appwrite/scope";
import { adminTables } from "@/lib/appwrite/server";
import { getBusinessByOwner } from "@/lib/appwrite/system";
import { requireUser } from "./session";

/**
 * The signed-in user's business and a BusinessScope locked to it, or null if the user hasn't
 * created one. The business ID always comes from the session — never from the request.
 */
export const findCurrentBusiness = cache(async () => {
  const user = await requireUser();
  const business = await getBusinessByOwner(adminTables(), user.$id);
  return business ? { business, scope: new BusinessScope(adminTables(), business.id) } : null;
});

/**
 * Like findCurrentBusiness, but redirects to /login (no session) or /onboarding (no business).
 * Every dashboard page and action uses this; all their data access goes through `scope`.
 */
export async function getCurrentBusiness() {
  const current = await findCurrentBusiness();
  if (!current) redirect("/onboarding");
  return current;
}
