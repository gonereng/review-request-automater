import { getCountries } from "libphonenumber-js";
import { z } from "zod";
import { isGoogleReviewUrl } from "@/lib/auth/helpers";
import {
  DEFAULT_EMAIL_BODY,
  DEFAULT_EMAIL_SUBJECT,
  DEFAULT_SMS_TEMPLATE,
  TEMPLATE_LIMITS,
  templateErrors,
} from "@/lib/sender/templates";

const validZone = (tz: string) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

export const profileSchema = z.object({
  name: z.string().trim().min(1, "Enter your business name.").max(120),
  googleReviewUrl: z
    .string()
    .trim()
    .refine(isGoogleReviewUrl, "Paste your Google review link (it starts with https://g.page/ or https://search.google.com/)."),
  timezone: z.string().refine(validZone, "Choose your time zone."),
  country: z.string().refine((c) => (getCountries() as string[]).includes(c), "Choose your country."),
});

const int = (min: number, max: number, label: string) =>
  z.coerce.number().int().min(min, `${label} is out of range.`).max(max, `${label} is out of range.`);

export const sendingSchema = z
  .object({
    delayHours: int(0, 720, "Delay"),
    sendWindowStart: int(0, 23, "Start hour"),
    sendWindowEnd: int(1, 24, "End hour"),
    cooldownDays: int(0, 365, "Cooldown"),
    smsEnabled: z.boolean(),
    emailEnabled: z.boolean(),
  })
  .refine((v) => v.sendWindowStart < v.sendWindowEnd, { message: "Sending hours must end after they start." })
  .refine((v) => v.sendWindowEnd - v.sendWindowStart >= 2, { message: "Allow at least 2 sending hours per day." })
  .refine((v) => v.smsEnabled || v.emailEnabled, { message: "Keep at least one channel (SMS or email) turned on." });

/** Validates message templates. Text equal to the default is stored as null so future default improvements apply. */
export function parseMessages(input: { smsTemplate: string; emailSubject: string; emailBody: string }) {
  const errors = [
    ...templateErrors(input.smsTemplate, { requireLink: true, maxLength: TEMPLATE_LIMITS.sms }).map((e) => `SMS text ${e}.`),
    ...templateErrors(input.emailSubject, { requireLink: false, maxLength: TEMPLATE_LIMITS.emailSubject }).map((e) => `Email subject ${e}.`),
    ...(input.emailSubject.includes("{link}") ? ["Email subject can't contain {link}."] : []),
    ...templateErrors(input.emailBody, { requireLink: false, maxLength: TEMPLATE_LIMITS.emailBody }).map((e) => `Email text ${e}.`),
  ];
  if (errors.length) return { ok: false as const, errors };
  const norm = (s: string) => s.replace(/\r\n/g, "\n").trim();
  const orNull = (value: string, def: string) => (norm(value) === norm(def) ? null : norm(value));
  return {
    ok: true as const,
    data: {
      smsTemplate: orNull(input.smsTemplate, DEFAULT_SMS_TEMPLATE),
      emailSubject: orNull(input.emailSubject, DEFAULT_EMAIL_SUBJECT),
      emailBody: orNull(input.emailBody, DEFAULT_EMAIL_BODY),
    },
  };
}

export function countryOptions() {
  const names = new Intl.DisplayNames(["en"], { type: "region" });
  return getCountries()
    .map((code) => ({ code, name: names.of(code) ?? code }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export const timezoneOptions = () => Intl.supportedValuesOf("timeZone");
