import type { Business, Channel, ReviewRequest } from "@/lib/intake/types";
import type { RequestPatch, SenderStore } from "./types";

/** In-memory SenderStore for tests. */
export class MemorySenderStore implements SenderStore {
  locks = new Map<string, number>();
  optOuts = new Set<string>();
  updatedAt = new Map<string, Date>();

  constructor(
    public requests: ReviewRequest[],
    public businesses: Business[],
    private clock: () => Date = () => new Date(),
  ) {}

  async acquireLock(name: string, ttlMs: number, now: Date) {
    const until = this.locks.get(name);
    if (until && until > now.getTime()) return false;
    this.locks.set(name, now.getTime() + ttlMs);
    return true;
  }
  async releaseLock(name: string) {
    this.locks.delete(name);
  }
  async listDue(now: Date, limit: number) {
    return this.requests
      .filter((r) => r.status === "pending" && r.sendAt && r.sendAt <= now)
      .sort((a, b) => a.sendAt!.getTime() - b.sendAt!.getTime())
      .slice(0, limit)
      .map((r) => ({ ...r }));
  }
  async listStuckSending(before: Date, limit: number) {
    return this.requests
      .filter((r) => r.status === "sending" && (this.updatedAt.get(r.id) ?? r.createdAt) < before)
      .slice(0, limit);
  }
  async countSentSince(businessId: string, since: Date) {
    return this.requests.filter((r) => r.businessId === businessId && r.status === "sent" && r.sentAt && r.sentAt >= since).length;
  }
  async getBusiness(id: string) {
    return this.businesses.find((b) => b.id === id) ?? null;
  }
  async optedOut(businessId: string, addresses: string[]) {
    return new Set(addresses.filter((a) => this.optOuts.has(`${businessId}|${a}`)));
  }
  async addOptOut(businessId: string, _channel: Channel, address: string) {
    this.optOuts.add(`${businessId}|${address}`);
  }
  async updateRequest(id: string, patch: RequestPatch) {
    const r = this.requests.find((x) => x.id === id);
    if (!r) throw new Error(`No request ${id}`);
    Object.assign(r, patch);
    this.updatedAt.set(id, this.clock());
  }
}
