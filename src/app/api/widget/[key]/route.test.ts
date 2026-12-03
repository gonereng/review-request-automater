import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TRIAL } from "@/lib/billing/plans";
import type { Business } from "@/lib/intake/types";

const KEY = "AbCdEfGhIjKlMnOpQrStUv";
let business: Business | null = null;

vi.mock("@/lib/appwrite/server", () => ({ adminTables: () => ({}) }));
vi.mock("@/lib/appwrite/system", () => ({ getBusinessByWidgetKey: async (_db: unknown, key: string) => (key === KEY ? business : null) }));
let ip = "203.0.113.7";
vi.mock("@/lib/auth/session", () => ({ clientIp: async () => ip }));

const { GET } = await import("./route");

const BROWSER = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";
const call = (key = KEY, ua = BROWSER) => GET(new Request(`https://app.test/api/widget/${key}?lang=en`, { headers: { "user-agent": ua } }), { params: Promise.resolve({ key }) });

const googleFetch = vi.fn(async () =>
  Response.json({
    rating: 4.8,
    userRatingCount: 42,
    googleMapsUri: "https://maps.google.com/?cid=1",
    reviews: [{ rating: 5, text: { text: "Great", languageCode: "en" }, authorAttribution: { displayName: "Ann" }, relativePublishTimeDescription: "a week ago" }],
  }),
);

let n = 0;
beforeEach(() => {
  vi.stubEnv("RATE_LIMIT_STORE", "memory");
  vi.stubEnv("GOOGLE_PLACES_API_KEY", "test-key");
  vi.stubEnv("BILLING_MODE", "");
  vi.stubGlobal("fetch", googleFetch);
  googleFetch.mockClear();
  business = {
    // A fresh ID per test, so monthly counters in the shared memory store don't carry over.
    id: `biz${++n}`,
    name: "Riverside Heating",
    googleReviewUrl: "https://g.page/r/abc/review",
    timezone: "America/New_York",
    country: "US",
    delayHours: 24,
    sendWindowStart: 9,
    sendWindowEnd: 20,
    cooldownDays: 90,
    smsEnabled: false,
    emailEnabled: true,
    createdAt: new Date(),
    trialEndsAt: new Date(Date.now() + 7 * 86_400_000),
    googlePlaceId: "ChIJN1t_tDeuEmsRUsoyG83frY4",
    widgetEnabled: true,
    widgetKey: KEY,
  };
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("GET /api/widget/[key]", () => {
  it("returns fresh Google data with CORS and no caching", async () => {
    const res = await call();
    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = await res.json();
    expect(body).toMatchObject({ mode: "full", business: { name: "Riverside Heating", writeReviewUrl: "https://g.page/r/abc/review" }, place: { rating: 4.8, totalReviews: 42 } });
    expect(body.reviews).toHaveLength(1);
    expect(googleFetch).toHaveBeenCalledTimes(1);
  });

  it("404s for unknown keys and turned-off widgets", async () => {
    expect((await call("NoSuchKeyNoSuchKeyNoSu")).status).toBe(404);
    expect((await call("bad")).status).toBe(404);
    business!.widgetEnabled = false;
    expect((await call()).status).toBe(404);
  });

  it("falls back to the review button, without calling Google, for crawlers and inactive plans", async () => {
    const bot = await (await call(KEY, "Googlebot/2.1")).json();
    expect(bot).toMatchObject({ mode: "link", place: null, reviews: [] });
    business!.trialEndsAt = new Date(Date.now() - 1000);
    expect((await (await call()).json()).mode).toBe("link");
    expect(googleFetch).not.toHaveBeenCalled();
  });

  it("stops calling Google once the month's views are used up", async () => {
    const modes: string[] = [];
    for (let i = 0; i < TRIAL.widgetViews + 2; i++) {
      ip = `198.51.100.${i % 250}`; // many visitors, so the per-visitor limit doesn't kick in first
      modes.push((await (await call()).json()).mode);
    }
    expect(modes.filter((m) => m === "full")).toHaveLength(TRIAL.widgetViews);
    expect(modes.slice(-2)).toEqual(["link", "link"]);
    expect(googleFetch).toHaveBeenCalledTimes(TRIAL.widgetViews);
  });

  it("limits each visitor and the whole server per day", async () => {
    ip = "203.0.113.99";
    const perVisitor: string[] = [];
    for (let i = 0; i < 62; i++) perVisitor.push((await (await call()).json()).mode);
    expect(perVisitor.slice(0, 60).every((m) => m === "full")).toBe(true);
    expect(perVisitor.slice(60)).toEqual(["link", "link"]);

    vi.stubEnv("GOOGLE_PLACES_WIDGET_DAILY_LIMIT", "1");
    ip = "203.0.113.100";
    // The global counter already has this test's hits, so a limit of 1 blocks immediately.
    expect((await (await call()).json()).mode).toBe("link");
  });

  it("falls back to the review button when Google fails", async () => {
    googleFetch.mockImplementationOnce(async () => new Response("quota", { status: 429 }));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await (await call()).json()).mode).toBe("link");
    spy.mockRestore();
  });
});
