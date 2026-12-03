"use server";

import { revalidatePath } from "next/cache";
import { getCurrentBusiness } from "@/lib/auth/current-business";
import { newWidgetKey } from "@/lib/reviews/widget";
import { parseReviewInput } from "@/lib/tools/review-link";

export type WidgetState = { ok?: boolean; error?: string; savedAt?: number } | null;

const done = (): WidgetState => {
  revalidatePath("/dashboard/widget");
  return { ok: true, savedAt: Date.now() };
};

/** Saves the Google listing: a Place ID, or a review/Maps link that contains one. */
export async function saveWidgetPlace(_prev: WidgetState, form: FormData): Promise<WidgetState> {
  const parsed = parseReviewInput(String(form.get("place") ?? ""));
  if (parsed.kind !== "ok" || !parsed.placeId) {
    return { error: "Search for your business, or paste its Place ID (it starts with “ChIJ”) or a review link that contains it." };
  }
  const { scope } = await getCurrentBusiness();
  await scope.updateBusiness({ googlePlaceId: parsed.placeId });
  return done();
}

export async function setWidgetEnabled(enabled: boolean): Promise<WidgetState> {
  const { business, scope } = await getCurrentBusiness();
  if (enabled && !business.googlePlaceId) return { error: "Choose your Google listing first." };
  await scope.updateBusiness(enabled && !business.widgetKey ? { widgetEnabled: true, widgetKey: newWidgetKey() } : { widgetEnabled: enabled });
  return done();
}

/** New embed key: the old embed code stops working (e.g. if it was copied to a site it shouldn't be on). */
export async function rotateWidgetKey(): Promise<WidgetState> {
  const { scope } = await getCurrentBusiness();
  await scope.updateBusiness({ widgetKey: newWidgetKey() });
  return done();
}
