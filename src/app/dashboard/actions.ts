"use server";

import { revalidatePath } from "next/cache";
import { AppwriteIntakeRepo, removeUnsentRequest, type RemoveResult } from "@/lib/appwrite/repo";
import { createApiKey, revokeApiKey } from "@/lib/auth/api-keys";
import { getCurrentBusiness } from "@/lib/auth/current-business";
import { parseCsv } from "@/lib/intake/csv";
import { ingestBatch, ingestEvent, summarize } from "@/lib/intake/ingest";
import { presentResult } from "@/lib/intake/present";
import { eventInputSchema, formatZodErrors } from "@/lib/intake/schema";

export type ManualState = { result?: ReturnType<typeof presentResult>; customerName?: string } | null;

export async function addManualEvent(_prev: ManualState, form: FormData): Promise<ManualState> {
  const { business, scope } = await getCurrentBusiness();
  const str = (k: string) => (form.get(k) as string | null) ?? undefined;
  const input = {
    customerName: str("customerName") ?? "",
    phone: str("phone"),
    email: str("email"),
    smsConsent: form.get("smsConsent") === "on",
    completedAt: form.get("when") === "earlier" ? str("completedAt") : undefined,
    staffName: str("staffName"),
    serviceType: str("serviceType"),
  };
  const result = await ingestEvent(new AppwriteIntakeRepo(scope), business, input, "manual");
  revalidatePath("/dashboard", "layout");
  return { result: presentResult(result), customerName: input.customerName };
}

export type CsvRowPreview = { line: number; customerName: string; contact: string; errors: string[] };

/** Step 1: check the file without writing anything. */
export async function previewCsv(text: string) {
  const parsed = parseCsv(text);
  const rows: CsvRowPreview[] = parsed.rows.map(({ line, data }) => {
    const check = eventInputSchema.safeParse(data);
    return {
      line,
      customerName: String(data.customerName ?? ""),
      contact: [data.phone, data.email].filter(Boolean).join(" · "),
      errors: check.success ? [] : formatZodErrors(check.error),
    };
  });
  return { fileErrors: parsed.fileErrors, mapping: parsed.mapping, unmappedHeaders: parsed.unmappedHeaders, rows };
}

/** Step 2: import. Rows go through the same pipeline as manual and webhook entries. */
export async function importCsv(text: string) {
  const { business, scope } = await getCurrentBusiness();
  const parsed = parseCsv(text);
  if (parsed.fileErrors.length) return { fileErrors: parsed.fileErrors, summary: null, results: [] };
  const results = await ingestBatch(new AppwriteIntakeRepo(scope), business, parsed.rows.map((r) => r.data), "csv");
  revalidatePath("/dashboard", "layout");
  return {
    fileErrors: [],
    summary: summarize(results),
    results: results.map((r, i) => ({ line: parsed.rows[i].line, customerName: String(parsed.rows[i].data.customerName), ...presentResult(r) })),
  };
}

export async function generateApiKey(name: string) {
  const { scope } = await getCurrentBusiness();
  const key = await createApiKey(scope, name.trim().slice(0, 80) || "Unnamed key");
  revalidatePath("/dashboard/api");
  return key;
}

export async function revokeApiKeyAction(form: FormData) {
  const { scope } = await getCurrentBusiness();
  await revokeApiKey(scope, String(form.get("keyId") ?? ""));
  revalidatePath("/dashboard/api");
}

/** Removes a request that hasn't been sent yet (only within the signed-in user's business). */
export async function removeRequestAction(requestId: string): Promise<RemoveResult> {
  const { scope } = await getCurrentBusiness();
  const result = await removeUnsentRequest(scope, String(requestId));
  revalidatePath("/dashboard", "layout");
  return result;
}
