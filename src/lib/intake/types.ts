import type { BillingFields } from "@/lib/billing/entitlement";

export type IntakeSource = "manual" | "csv" | "webhook";
export type Channel = "sms" | "email";
export type RequestStatus = "pending" | "sending" | "sent" | "failed" | "cancelled" | "skipped";
export const REQUEST_STATUSES: RequestStatus[] = ["pending", "sending", "sent", "failed", "cancelled", "skipped"];
export type SkipReason =
  | "no_sms_consent"
  | "no_channel"
  | "asked_recently"
  | "too_old"
  | "opted_out"
  | "subscription_inactive"
  | "plan_limit";
export const SKIP_REASONS: SkipReason[] = [
  "no_sms_consent",
  "no_channel",
  "asked_recently",
  "too_old",
  "opted_out",
  "subscription_inactive",
  "plan_limit",
];

/**
 * Requests that haven't gone out can be removed. "sent" is history, and "sending" means the
 * sender is handing it to Twilio/Resend right now.
 */
export const REMOVABLE_STATUSES: readonly RequestStatus[] = ["pending", "skipped", "failed", "cancelled"];
export const canRemoveRequest = (status: RequestStatus) => REMOVABLE_STATUSES.includes(status);

export interface Business extends BillingFields {
  id: string;
  name: string;
  googleReviewUrl: string;
  /** IANA zone, e.g. "America/New_York" — used for quiet hours and dates without offset. */
  timezone: string;
  /** ISO 3166 alpha-2, e.g. "US" — default region for phone numbers and date order in CSVs. */
  country: string;
  delayHours: number;
  /** Local hour (0-23) from which messages may be sent. */
  sendWindowStart: number;
  /** Local hour (0-23) after which messages are held until the next morning. */
  sendWindowEnd: number;
  /** Don't ask the same customer again within this many days. */
  cooldownDays: number;
  smsEnabled: boolean;
  emailEnabled: boolean;
  /** Custom message texts with {first_name}, {business}, {link}. Empty = built-in default. */
  smsTemplate?: string | null;
  emailSubject?: string | null;
  emailBody?: string | null;
  stripeCustomerId?: string | null;
  stripeSubscriptionId?: string | null;
  /** Google Place ID for the review widget. The only Google data we may store indefinitely. */
  googlePlaceId?: string | null;
  widgetEnabled?: boolean;
  /** Public ID in the widget embed code. */
  widgetKey?: string | null;
}

export interface ReviewRequest {
  id: string;
  businessId: string;
  source: IntakeSource;
  externalId: string | null;
  dedupeKey: string;
  customerName: string;
  phone: string | null; // E.164
  email: string | null; // lower-cased
  smsConsent: boolean;
  channel: Channel | null;
  completedAt: Date;
  sendAt: Date | null;
  status: RequestStatus;
  skipReason: SkipReason | null;
  staffName: string | null;
  serviceType: string | null;
  /** Random token used in the tracked review link (/r/…) and unsubscribe link (/u/…). */
  linkToken: string;
  attempts: number;
  sentAt: Date | null;
  clickedAt: Date | null;
  providerMessageId: string | null;
  error: string | null;
  createdAt: Date;
}

/** Fields the sender fills in later; intake always starts them empty. */
type SendState = "attempts" | "sentAt" | "clickedAt" | "providerMessageId" | "error";
export type NewReviewRequest = Omit<ReviewRequest, "id" | "createdAt" | SendState>;

export class DuplicateKeyError extends Error {
  constructor() {
    super("Duplicate dedupe key");
  }
}

/** Storage boundary for intake — implemented for Appwrite and in-memory (tests). */
export interface IntakeRepo {
  findByDedupeKey(businessId: string, dedupeKey: string): Promise<ReviewRequest | null>;
  /** Most recent pending/sent request to this phone or email created after `since`. */
  findRecentForContact(
    businessId: string,
    contact: { phone: string | null; email: string | null },
    since: Date,
  ): Promise<ReviewRequest | null>;
  /** Which of these addresses have opted out (SMS STOP / email unsubscribe) for this business. */
  optedOut(businessId: string, addresses: string[]): Promise<Set<string>>;
  /** Must throw DuplicateKeyError when dedupeKey already exists (race-safe uniqueness). */
  create(data: NewReviewRequest): Promise<ReviewRequest>;
}

export type IngestResult =
  | { status: "scheduled"; request: ReviewRequest }
  | { status: "skipped"; reason: SkipReason; request: ReviewRequest }
  | { status: "duplicate"; existingId: string }
  | { status: "invalid"; errors: string[] };
