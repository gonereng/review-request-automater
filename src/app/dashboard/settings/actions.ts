"use server";

import { revalidatePath } from "next/cache";
import { adminTables } from "@/lib/appwrite/server";
import { updateBusiness } from "@/lib/appwrite/repo";
import { getCurrentBusiness } from "@/lib/auth/current-business";
import { parseMessages, profileSchema, sendingSchema } from "@/lib/business/validation";

export type SettingsState = { ok?: boolean; error?: string; savedAt?: number } | null;

const str = (form: FormData, k: string) => String(form.get(k) ?? "");

async function save(patch: Parameters<typeof updateBusiness>[2]): Promise<SettingsState> {
  const business = await getCurrentBusiness();
  await updateBusiness(adminTables(), business.id, patch);
  revalidatePath("/dashboard", "layout");
  return { ok: true, savedAt: Date.now() };
}

export async function saveProfile(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const parsed = profileSchema.safeParse({
    name: str(form, "name"),
    googleReviewUrl: str(form, "googleReviewUrl"),
    timezone: str(form, "timezone"),
    country: str(form, "country"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  return save(parsed.data);
}

export async function saveSending(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const parsed = sendingSchema.safeParse({
    delayHours: str(form, "delayHours"),
    sendWindowStart: str(form, "sendWindowStart"),
    sendWindowEnd: str(form, "sendWindowEnd"),
    cooldownDays: str(form, "cooldownDays"),
    smsEnabled: form.get("smsEnabled") === "on",
    emailEnabled: form.get("emailEnabled") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  return save(parsed.data);
}

export async function saveMessages(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const parsed = parseMessages({ smsTemplate: str(form, "smsTemplate"), emailSubject: str(form, "emailSubject"), emailBody: str(form, "emailBody") });
  if (!parsed.ok) return { error: parsed.errors.join(" ") };
  return save(parsed.data);
}
