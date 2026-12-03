import { afterEach, describe, expect, it, vi } from "vitest";
import type { Entitlement } from "@/lib/billing/entitlement";
import { PLANS, TRIAL } from "@/lib/billing/plans";
import { googlePlacesSource, mapReview, safeUrl } from "./google-places";
import { isBot, isWidgetKey, monthWindow, newWidgetKey, widgetLanguage, widgetMonthlyLimit } from "./widget";

const PLACE_ID = "ChIJN1t_tDeuEmsRUsoyG83frY4";

const apiReview = {
  name: "places/x/reviews/1",
  rating: 5,
  relativePublishTimeDescription: "2 weeks ago",
  text: { text: "Great service, fixed our AC the same day.", languageCode: "en" },
  originalText: { text: "Great service, fixed our AC the same day.", languageCode: "en" },
  authorAttribution: { displayName: "Ann Lee", uri: "https://www.google.com/maps/contrib/123", photoUri: "https://lh3.googleusercontent.com/a/photo" },
  publishTime: "2026-11-19T10:00:00Z",
  flagContentUri: "https://www.google.com/local/review/rap/report?postId=1",
  googleMapsUri: "https://www.google.com/maps/reviews/data=1",
};

describe("mapReview", () => {
  it("keeps everything Google requires us to show", () => {
    expect(mapReview(apiReview)).toEqual({
      authorName: "Ann Lee",
      authorUrl: "https://www.google.com/maps/contrib/123",
      authorPhotoUrl: "https://lh3.googleusercontent.com/a/photo",
      rating: 5,
      relativeTime: "2 weeks ago",
      text: "Great service, fixed our AC the same day.",
      translated: false,
      reviewUrl: "https://www.google.com/maps/reviews/data=1",
      flagUrl: "https://www.google.com/local/review/rap/report?postId=1",
      visitDate: null,
    });
  });

  it("flags translations and keeps the visit date (required for France)", () => {
    const r = mapReview({ ...apiReview, text: { text: "Very good", languageCode: "en" }, originalText: { text: "Très bien", languageCode: "fr" }, visitDate: { year: 2026, month: 3 } });
    expect(r?.translated).toBe(true);
    expect(r?.visitDate).toEqual({ year: 2026, month: 3 });
    expect(mapReview({ ...apiReview, text: { text: "Hi", languageCode: "en-US" }, originalText: { text: "Hi", languageCode: "en" } })?.translated).toBe(false);
  });

  it("drops unsafe links and invalid ratings, and allows reviews without text", () => {
    const r = mapReview({ ...apiReview, authorAttribution: { displayName: "X", uri: "javascript:alert(1)", photoUri: "http://insecure" }, text: undefined, originalText: undefined });
    expect(r?.authorUrl).toBeNull();
    expect(r?.authorPhotoUrl).toBeNull();
    expect(r?.text).toBe("");
    expect(mapReview({ ...apiReview, rating: 0 })).toBeNull();
    expect(mapReview({ ...apiReview, rating: undefined })).toBeNull();
  });

  it("safeUrl only allows https", () => {
    expect(safeUrl("https://example.com/a")).toBe("https://example.com/a");
    expect(safeUrl("data:text/html,x")).toBeNull();
    expect(safeUrl(42)).toBeNull();
  });
});

describe("googlePlacesSource", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("requests only the fields the widget shows, and maps the response", async () => {
    vi.stubEnv("GOOGLE_PLACES_API_KEY", "test-key");
    const fetchImpl = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () =>
      Response.json({ rating: 4.7333, userRatingCount: 128, googleMapsUri: "https://maps.google.com/?cid=1", reviews: [apiReview, { ...apiReview, rating: 9 }] }),
    );
    const data = await googlePlacesSource(fetchImpl as unknown as typeof fetch).fetch({ placeId: PLACE_ID }, { language: "de" });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(String(url)).toBe(`https://places.googleapis.com/v1/places/${PLACE_ID}?languageCode=de`);
    expect((init?.headers as Record<string, string>)["X-Goog-FieldMask"]).toBe("rating,userRatingCount,googleMapsUri,reviews");
    expect(data.place).toEqual({ rating: 4.7, totalReviews: 128, mapsUrl: "https://maps.google.com/?cid=1" });
    expect(data.reviews).toHaveLength(1);
  });

  it("fails on API errors and invalid Place IDs", async () => {
    vi.stubEnv("GOOGLE_PLACES_API_KEY", "test-key");
    const failing = vi.fn(async () => new Response("denied", { status: 403 })) as unknown as typeof fetch;
    await expect(googlePlacesSource(failing).fetch({ placeId: PLACE_ID }, { language: "en" })).rejects.toThrow("Places API 403");
    await expect(googlePlacesSource(failing).fetch({ placeId: "../../x" }, { language: "en" })).rejects.toThrow("Invalid Place ID");
  });
});

describe("widget limits and helpers", () => {
  const ent = (e: Partial<Entitlement>): Entitlement => ({ kind: "trial", canSend: true, plan: null, limit: 0, usageSince: new Date(0), trialEndsAt: null, ...e });

  it("gives each plan its monthly views and nothing when inactive", () => {
    expect(widgetMonthlyLimit(ent({ kind: "trial" }))).toBe(TRIAL.widgetViews);
    expect(widgetMonthlyLimit(ent({ kind: "active", plan: "starter" }))).toBe(PLANS.starter.widgetViews);
    expect(widgetMonthlyLimit(ent({ kind: "past_due", plan: "pro" }))).toBe(PLANS.pro.widgetViews);
    expect(widgetMonthlyLimit(ent({ kind: "trial_expired" }))).toBe(0);
    expect(widgetMonthlyLimit(ent({ kind: "inactive", plan: "pro" }))).toBe(0);
    expect(widgetMonthlyLimit(ent({ kind: "unlimited" }))).toBe(Number.POSITIVE_INFINITY);
  });

  it("counts calendar months in the business's time zone", () => {
    // 03:00 UTC on Feb 1 is still January in New York.
    const w = monthWindow(new Date("2027-02-01T03:00:00Z"), "America/New_York");
    expect(new Date(w.start).toISOString()).toBe("2027-01-01T05:00:00.000Z");
    expect(new Date(w.end).toISOString()).toBe("2027-02-01T05:00:00.000Z");
  });

  it("makes random keys and accepts only valid languages", () => {
    const k = newWidgetKey();
    expect(isWidgetKey(k)).toBe(true);
    expect(newWidgetKey()).not.toBe(k);
    expect(isWidgetKey("../x")).toBe(false);
    expect(widgetLanguage("pt-BR")).toBe("pt-BR");
    expect(widgetLanguage("de")).toBe("de");
    expect(widgetLanguage("en&key=1")).toBe("en");
    expect(widgetLanguage(null)).toBe("en");
  });

  it("recognizes crawlers", () => {
    expect(isBot("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)")).toBe(true);
    expect(isBot("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0 Safari/537.36")).toBe(true);
    expect(isBot(null)).toBe(true);
    expect(isBot("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1")).toBe(false);
  });
});
