import { describe, expect, it, vi } from "vitest";
import { explainOAuthStartFailure } from "./oauth-diagnostics";

const opts = {
  endpoint: "https://cloud.appwrite.io/v1",
  projectId: "p1",
  apiKey: "k",
  provider: "google",
  success: "https://reviews.example.com/auth/callback?next=%2Fdashboard",
  failure: "https://reviews.example.com/login?error=oauth",
};
const reply = (status: number, body: unknown) => vi.fn(async () => new Response(JSON.stringify(body), { status }));

describe("explainOAuthStartFailure", () => {
  it("points at the missing Web platform for a rejected redirect URL", async () => {
    const f = reply(400, { message: "Invalid `success` param: URL host must be one of: localhost, cloud.appwrite.io", code: 400 });
    const text = await explainOAuthStartFailure(opts, f);
    expect(text).toContain("Appwrite answered 400: Invalid `success` param");
    expect(text).toContain('add a Web platform with the hostname "reviews.example.com"');
    const [url, init] = f.mock.calls[0] as unknown as [URL, RequestInit];
    expect(url.toString()).toContain("/account/tokens/oauth2/google?success=");
    expect(init.redirect).toBe("manual");
  });

  it("explains a disabled provider", async () => {
    const text = await explainOAuthStartFailure(opts, reply(412, { message: "This provider is disabled." }));
    expect(text).toContain("enable the google provider");
  });

  it("reports when Appwrite can't be reached", async () => {
    const text = await explainOAuthStartFailure(opts, vi.fn(async () => Promise.reject(new Error("ECONNREFUSED"))));
    expect(text).toContain("Could not reach Appwrite");
  });
});
