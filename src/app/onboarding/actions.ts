"use server";

import { redirect } from "next/navigation";
import { adminTables } from "@/lib/appwrite/server";
import { createBusiness } from "@/lib/appwrite/system";
import { TRIAL } from "@/lib/billing/plans";
import { profileSchema } from "@/lib/business/validation";
import { requireUser } from "@/lib/auth/session";

export type OnboardingState = { error?: string } | null;

export async function createBusinessAction(_prev: OnboardingState, form: FormData): Promise<OnboardingState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse(Object.fromEntries(["name", "googleReviewUrl", "timezone", "country"].map((k) => [k, String(form.get(k) ?? "")])));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  await createBusiness(adminTables(), user.$id, {
    ...parsed.data,
    delayHours: 24,
    sendWindowStart: 9,
    sendWindowEnd: 20,
    cooldownDays: 90,
    smsEnabled: true,
    emailEnabled: true,
    trialEndsAt: new Date(Date.now() + TRIAL.days * 86_400_000),
  });
  redirect("/dashboard");
}
