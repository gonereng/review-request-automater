import { DuplicateKeyError, type IntakeRepo, type NewReviewRequest, type ReviewRequest } from "./types";

/** In-memory IntakeRepo for tests and local experiments. */
export class MemoryIntakeRepo implements IntakeRepo {
  rows: ReviewRequest[] = [];
  optOuts = new Set<string>(); // `${businessId}|${address}`
  private seq = 0;

  constructor(private clock: () => Date = () => new Date()) {}

  async findByDedupeKey(businessId: string, dedupeKey: string) {
    return this.rows.find((r) => r.businessId === businessId && r.dedupeKey === dedupeKey) ?? null;
  }

  async findRecentForContact(businessId: string, contact: { phone: string | null; email: string | null }, since: Date) {
    return (
      this.rows.find(
        (r) =>
          r.businessId === businessId &&
          (r.status === "pending" || r.status === "sent") &&
          r.createdAt >= since &&
          ((contact.phone && r.phone === contact.phone) || (contact.email && r.email === contact.email)),
      ) ?? null
    );
  }

  async optedOut(businessId: string, addresses: string[]) {
    return new Set(addresses.filter((a) => this.optOuts.has(`${businessId}|${a}`)));
  }

  async create(data: NewReviewRequest) {
    if (this.rows.some((r) => r.dedupeKey === data.dedupeKey)) throw new DuplicateKeyError();
    const row: ReviewRequest = {
      ...data,
      id: `req_${++this.seq}`,
      createdAt: this.clock(),
      attempts: 0,
      sentAt: null,
      clickedAt: null,
      providerMessageId: null,
      error: null,
    };
    this.rows.push(row);
    return row;
  }
}
