import type { Business, Channel, RequestStatus, ReviewRequest, SkipReason } from "@/lib/intake/types";

export type SendOutcome =
  | { ok: true; providerMessageId: string }
  /** permanent: retrying won't help (bad number, opted out). optOut: the recipient unsubscribed. */
  | { ok: false; permanent: boolean; optOut?: boolean; error: string };

export interface SmsMessage {
  to: string;
  body: string;
  idempotencyKey: string;
}

export interface EmailMessage {
  to: string;
  fromName: string;
  subject: string;
  html: string;
  text: string;
  headers: Record<string, string>;
  idempotencyKey: string;
}

export interface SmsProvider {
  sendSms(msg: SmsMessage): Promise<SendOutcome>;
}
export interface EmailProvider {
  sendEmail(msg: EmailMessage): Promise<SendOutcome>;
}

export type RequestPatch = Partial<{
  status: RequestStatus;
  skipReason: SkipReason | null;
  channel: Channel | null;
  sendAt: Date | null;
  sentAt: Date | null;
  attempts: number;
  providerMessageId: string | null;
  error: string | null;
}>;

/** Storage the sender needs — implemented for Appwrite and in-memory (tests). */
export interface SenderStore {
  /** Returns false if another run holds the lock. Expired locks are taken over. */
  acquireLock(name: string, ttlMs: number, now: Date): Promise<boolean>;
  releaseLock(name: string): Promise<void>;
  /** status = pending AND sendAt <= now, oldest first. */
  listDue(now: Date, limit: number): Promise<ReviewRequest[]>;
  /** status = sending AND updated before `before` — runs that crashed mid-send. */
  listStuckSending(before: Date, limit: number): Promise<ReviewRequest[]>;
  getBusiness(id: string): Promise<Business | null>;
  /** Requests with status "sent" and sentAt >= since (for plan limits). */
  countSentSince(businessId: string, since: Date): Promise<number>;
  optedOut(businessId: string, addresses: string[]): Promise<Set<string>>;
  addOptOut(businessId: string, channel: Channel, address: string, source: string): Promise<void>;
  /** Returns false if the request no longer exists (removed by the owner). */
  updateRequest(id: string, patch: RequestPatch): Promise<boolean>;
}

export interface SenderConfig {
  /** Public base URL of the Next.js app, used for tracked links, e.g. https://app.example.com */
  appUrl: string;
  maxAttempts: number;
  batchSize: number;
  /** Stop picking up new messages after this long so the function doesn't hit its timeout. */
  timeBudgetMs: number;
}

export interface RunSummary {
  locked: boolean;
  sent: number;
  retrying: number;
  failed: number;
  skipped: number;
  deferred: number;
  recoveredStuck: number;
}
