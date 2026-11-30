import { describe, expect, it } from "vitest";
import { AppwriteException } from "node-appwrite";
import { authErrorMessage, isGoogleReviewUrl, safeNext } from "./helpers";
import { rateLimit } from "./rate-limit";

describe("safeNext", () => {
  it("allows only relative paths", () => {
    expect(safeNext("/dashboard/import")).toBe("/dashboard/import");
    expect(safeNext("//evil.com")).toBe("/dashboard");
    expect(safeNext("/\\evil.com")).toBe("/dashboard");
    expect(safeNext("https://evil.com")).toBe("/dashboard");
    expect(safeNext(undefined)).toBe("/dashboard");
  });
});

describe("authErrorMessage", () => {
  const err = (type: string, code = 400) => new AppwriteException("x", code, type);
  it("doesn't reveal whether an account exists on sign-in", () => {
    expect(authErrorMessage(err("user_invalid_credentials", 401), "signin")).toBe("Invalid email or password.");
    expect(authErrorMessage(err("user_blocked", 401), "signin")).toBe("Invalid email or password.");
  });
  it("explains duplicate sign-ups", () => {
    expect(authErrorMessage(err("user_already_exists", 409), "signup")).toMatch(/already exists/);
  });
  it("falls back to a generic message", () => {
    expect(authErrorMessage(new Error("boom"), "signin")).toMatch(/Something went wrong/);
  });
});

describe("isGoogleReviewUrl", () => {
  it("accepts Google review links only", () => {
    expect(isGoogleReviewUrl("https://g.page/r/CabcXYZ/review")).toBe(true);
    expect(isGoogleReviewUrl("https://search.google.com/local/writereview?placeid=ChIJ123")).toBe(true);
    expect(isGoogleReviewUrl("https://maps.app.goo.gl/abc")).toBe(true);
    expect(isGoogleReviewUrl("http://g.page/r/x/review")).toBe(false);
    expect(isGoogleReviewUrl("https://google.com.evil.io/x")).toBe(false);
    expect(isGoogleReviewUrl("https://notgoogle.com/x")).toBe(false);
    expect(isGoogleReviewUrl("not a url")).toBe(false);
  });
});

describe("rateLimit", () => {
  it("blocks after the limit and resets after the window", () => {
    const t = 1_000_000;
    for (let i = 0; i < 3; i++) expect(rateLimit("k", 3, 1000, t).ok).toBe(true);
    expect(rateLimit("k", 3, 1000, t + 10)).toEqual({ ok: false, retryAfterMs: 990 });
    expect(rateLimit("k", 3, 1000, t + 1000).ok).toBe(true);
  });
});
