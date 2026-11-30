import { DateTime } from "luxon";
import type { Business } from "./types";

/** Moves a time into the business's sending window (e.g. 21:30 → 09:00 next day). */
export function clampToSendingWindow(
  time: Date,
  business: Pick<Business, "timezone" | "sendWindowStart" | "sendWindowEnd">,
): Date {
  const local = DateTime.fromJSDate(time).setZone(business.timezone);
  const startOfWindow = { hour: business.sendWindowStart, minute: 0, second: 0, millisecond: 0 };
  if (local.hour < business.sendWindowStart) return local.set(startOfWindow).toJSDate();
  if (local.hour >= business.sendWindowEnd) return local.plus({ days: 1 }).set(startOfWindow).toJSDate();
  return time;
}

/** completedAt + delay, never in the past, and only inside the sending window. */
export function computeSendAt(
  completedAt: Date,
  business: Pick<Business, "timezone" | "delayHours" | "sendWindowStart" | "sendWindowEnd">,
  now: Date,
): Date {
  const due = new Date(completedAt.getTime() + business.delayHours * 3_600_000);
  const earliest = due < now ? now : due;
  return clampToSendingWindow(earliest, business);
}
