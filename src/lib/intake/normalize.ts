import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";
import { DateTime } from "luxon";

export function normalizePhone(raw: string, country: string): string | null {
  const parsed = parsePhoneNumberFromString(raw, country.toUpperCase() as CountryCode);
  return parsed && parsed.isValid() ? parsed.number : null;
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

const TRUTHY = new Set(["1", "true", "yes", "y", "x", "ja", "j", "oui", "si", "sí"]);

export function parseBooleanLike(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  if (typeof value !== "string") return false;
  return TRUTHY.has(value.trim().toLowerCase());
}

/** Formats tried (in the business's time zone) when a value isn't ISO 8601. */
function dateFormats(country: string): string[] {
  // US-style month-first only for the US; day-first everywhere else.
  const slashed = country.toUpperCase() === "US" ? ["M/d/yyyy", "M/d/yy"] : ["d/M/yyyy", "d/M/yy"];
  const dotted = ["d.M.yyyy", "d.M.yy"];
  const withTime = (fs: string[]) => fs.flatMap((f) => [`${f} H:mm`, `${f} h:mm a`, `${f}, H:mm`, f]);
  return [...withTime(slashed), ...withTime(dotted), "yyyy-MM-dd HH:mm", "yyyy-MM-dd HH:mm:ss"];
}

/**
 * Parses a completion time. Values without an offset are interpreted in the business's zone.
 * Date-only values (no time) are treated as end of business day (18:00 local) so the
 * delay is counted from a realistic moment rather than midnight.
 */
export function parseCompletedAt(
  value: string | Date | null | undefined,
  opts: { timezone: string; country: string; now: Date },
): Date | null {
  if (value == null || value === "") return opts.now;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;

  const s = value.trim();
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(s) || /^\d{1,2}[./]\d{1,2}[./]\d{2,4}$/.test(s);

  let dt = DateTime.fromISO(s, { zone: opts.timezone, setZone: true });
  if (!dt.isValid) {
    for (const fmt of dateFormats(opts.country)) {
      dt = DateTime.fromFormat(s, fmt, { zone: opts.timezone, locale: "en-US" });
      if (dt.isValid) break;
    }
  }
  if (!dt.isValid) return null;
  if (isDateOnly) dt = dt.set({ hour: 18, minute: 0 });
  return dt.toJSDate();
}
