"use server";

import { redirect } from "next/navigation";
import { getCountries } from "libphonenumber-js";
import { z } from "zod";
import { adminTables } from "@/lib/appwrite/server";
import { createBusiness } from "@/lib/appwrite/repo";
import { isGoogleReviewUrl } from "@/lib/auth/helpers";
import { requireUser } from "@/lib/auth/session";

export type OnboardingState = { error?: string } | null;

const validZone = (tz: string) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

const schema = z.object({
  name: z.string().trim().min(1, "Enter your business name.").max(120),
  googleReviewUrl: z.string().trim().refine(isGoogleReviewUrl, "Paste your Google review link (it starts with https://g.page/ or https://search.google.com/)."),
  timezone: z.string().refine(validZone, "Choose your time zone."),
  country: z.string().refine((c) => (getCountries() as string[]).includes(c), "Choose your country."),
});

export async function createBusinessAction(_prev: OnboardingState, form: FormData): Promise<OnboardingState> {
  const user = await requireUser();
  const parsed = schema.safeParse(Object.fromEntries(["name", "googleReviewUrl", "timezone", "country"].map((k) => [k, String(form.get(k) ?? "")])));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  await createBusiness(adminTables(), user.$id, {
    ...parsed.data,
    delayHours: 24,
    sendWindowStart: 9,
    sendWindowEnd: 20,
    cooldownDays: 90,
    smsEnabled: true,
    emailEnabled: true,
  });
  redirect("/dashboard");
}
