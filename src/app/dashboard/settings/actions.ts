"use server";

import { revalidatePath } from "next/cache";
import { adminTables } from "@/lib/appwrite/server";
import { updateBusiness } from "@/lib/appwrite/repo";
import { getCurrentBusiness } from "@/lib/auth/current-business";
import { z } from "zod";
import { checkRateLimits } from "@/lib/auth/rate-limit";
import { appUrl, requireUser } from "@/lib/auth/session";
import { parseMessages, profileSchema, sendingSchema } from "@/lib/business/validation";
import { normalizePhone } from "@/lib/intake/normalize";
import { sendersFromEnv } from "@/lib/sender/from-env";
import { sendTestMessage } from "@/lib/sender/test-send";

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

export type TestSendState = { ok?: boolean; message?: string; error?: string; at?: number } | null;

/**
 * Sends the texts currently in the editor (saved or not) to the owner. Rate-limited per
 * business because SMS costs money and an open "send to any number" button invites abuse.
 */
export async function sendTestAction(_prev: TestSendState, form: FormData): Promise<TestSendState> {
  const user = await requireUser();
  const business = await getCurrentBusiness();
  const channel = str(form, "channel") === "sms" ? "sms" : "email";
  const rawTo = str(form, "to").trim();

  const parsed = parseMessages({ smsTemplate: str(form, "smsTemplate"), emailSubject: str(form, "emailSubject"), emailBody: str(form, "emailBody") });
  if (!parsed.ok) return { error: `Fix the message first: ${parsed.errors.join(" ")}`, at: Date.now() };

  let to: string | null;
  if (channel === "sms") {
    to = normalizePhone(rawTo, business.country);
    if (!to) return { error: "Enter a valid mobile number.", at: Date.now() };
  } else {
    to = z.email().safeParse(rawTo).success ? rawTo.toLowerCase() : null;
    if (!to) return { error: "Enter a valid email address.", at: Date.now() };
  }

  if (!(await checkRateLimits([
    { key: `test:hour:${business.id}`, limit: 5, windowMs: 3_600_000 },
    { key: `test:day:${business.id}`, limit: 20, windowMs: 86_400_000 },
  ])).ok)
    return { error: "You've sent several tests recently. Please try again in an hour.", at: Date.now() };

  const { sms, email } = sendersFromEnv(process.env, () => {});
  const result = await sendTestMessage({
    business,
    templates: parsed.data,
    channel,
    to,
    recipientName: user.name || "there",
    appUrl: appUrl(),
    sms,
    email,
  });
  return result.ok ? { ok: true, message: result.message, at: Date.now() } : { error: result.error, at: Date.now() };
}
