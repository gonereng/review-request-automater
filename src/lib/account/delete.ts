import type { BusinessScope } from "@/lib/appwrite/scope";
import { TABLES } from "@/lib/appwrite/server";
import type { Business } from "@/lib/intake/types";

export interface DeleteAccountDeps {
  scope: BusinessScope;
  business: Business;
  userId: string;
  /** Cancels any paid subscription immediately. Must throw if that's not possible. */
  cancelSubscription: (business: Business) => Promise<void>;
  /** Deletes the login (and with it all sessions). */
  deleteUser: (userId: string) => Promise<void>;
  log?: (msg: string) => void;
}

export interface DeleteAccountSummary {
  reviewRequests: number;
  apiKeys: number;
  optOuts: number;
}

/**
 * Permanently deletes a business account, in an order that fails safe:
 *  1. cancel the Stripe subscription — if this fails, nothing is deleted, so nobody keeps paying
 *     for an account that no longer exists;
 *  2. delete the business's data (review requests — scheduled ones are then never sent —, API keys,
 *     opt-outs) and the business itself;
 *  3. delete the login.
 * Every step is idempotent, so running it again after a partial failure finishes the job.
 * Invoices stay with Stripe for the legally required retention period.
 */
export async function deleteAccount(deps: DeleteAccountDeps): Promise<DeleteAccountSummary> {
  const { scope, business } = deps;
  if (scope.businessId !== business.id) throw new Error("Business mismatch");

  await deps.cancelSubscription(business);

  const summary: DeleteAccountSummary = {
    reviewRequests: await scope.deleteAll(TABLES.reviewRequests),
    apiKeys: await scope.deleteAll(TABLES.apiKeys),
    optOuts: await scope.deleteAll(TABLES.optOuts),
  };
  await scope.deleteBusiness();
  await deps.deleteUser(deps.userId);
  deps.log?.(`Deleted account ${deps.userId} / business ${business.id}: ${JSON.stringify(summary)}`);
  return summary;
}

/** The owner must type the business name to confirm (case and surrounding spaces don't matter). */
export const confirmsDeletion = (typed: string, businessName: string) =>
  typed.trim().toLowerCase() === businessName.trim().toLowerCase() && businessName.trim().length > 0;
