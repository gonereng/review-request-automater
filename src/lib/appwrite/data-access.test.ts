/**
 * Architecture guard: keeps one business from reading or changing another's data.
 *
 * The server talks to Appwrite with an API key, which bypasses Appwrite's permissions, so
 * isolation depends on every query being limited to the right business. These rules make
 * that structural instead of something each new feature has to remember:
 *
 *  A. Only a few data-layer files may call TablesDB row methods directly. Everything else
 *     goes through BusinessScope (one business) or system.ts (deliberate cross-business lookups).
 *  B. Only listed files may import the cross-business lookups in system.ts.
 *  C. Only listed files may create a BusinessScope from an ID. Dashboard code gets its scope
 *     from getCurrentBusiness(), which takes the business from the session.
 *  D. Dashboard code may not touch the raw database client at all.
 *
 * If this test fails, route the new code through BusinessScope. Only extend an allowlist
 * for code that genuinely must work across businesses, and say why next to the entry.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "../../..");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "node_modules" || name === "dist" ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [relative(ROOT, path)] : [];
  });
}

const files = [...sourceFiles(join(ROOT, "src")), ...sourceFiles(join(ROOT, "functions"))];
const read = (f: string) => readFileSync(join(ROOT, f), "utf8");

const RAW_ROW_CALL = /\.(listRows|getRow|createRow|createRows|updateRow|updateRows|upsertRow|upsertRows|deleteRow|deleteRows|incrementRowColumn|decrementRowColumn)\s*\(/;

const RAW_ACCESS_ALLOWED: Record<string, string> = {
  "src/lib/appwrite/scope.ts": "the business-scoped door itself",
  "src/lib/appwrite/system.ts": "cross-business lookups (login, API key, token, Stripe customer)",
  "src/lib/appwrite/sender-store.ts": "scheduled sender works across all businesses",
  "src/lib/appwrite/rate-limit-store.ts": "rate-limit counters, not business data",
};

const SYSTEM_IMPORT_ALLOWED: Record<string, string> = {
  "src/lib/auth/current-business.ts": "finds the signed-in user's business",
  "src/lib/appwrite/sender-store.ts": "scheduled sender",
  "src/lib/billing/stripe.ts": "Stripe webhook finds the business by customer",
  "src/lib/unsubscribe.ts": "public unsubscribe link → its request",
  "src/app/r/[token]/route.ts": "public review link → its request",
  "src/app/api/v1/events/route.ts": "API key → its business",
  "src/app/api/v1/me/route.ts": "API key → its business (key check for integrations)",
  "src/app/onboarding/actions.ts": "creates the user's business",
  "src/app/api/widget/[key]/route.ts": "public widget embed key → its business",
};

const NEW_SCOPE_ALLOWED: Record<string, string> = {
  "src/lib/auth/current-business.ts": "business from the session",
  "src/lib/appwrite/sender-store.ts": "business of a due request",
  "src/lib/billing/stripe.ts": "business matched to a verified Stripe event",
  "src/lib/unsubscribe.ts": "business of the token's request",
  "src/app/r/[token]/route.ts": "business of the token's request",
  "src/app/api/v1/events/route.ts": "business of the API key",
  "src/app/api/v1/me/route.ts": "business of the API key",
};

/**
 * True if the file imports the BusinessScope class as a value (so it could construct one),
 * however it's renamed. `import type` and `type BusinessScope` only give the type and are fine.
 */
export function importsScopeClass(src: string): boolean {
  const imports = src.matchAll(/import\s+(type\s+)?\{([^}]*)\}\s+from\s+["']([^"']+)["']/g);
  for (const [, typeOnly, names, from] of imports) {
    if (typeOnly || !/(^|\/)scope$/.test(from)) continue;
    if (names.split(",").some((n) => /^\s*BusinessScope\b/.test(n))) return true;
  }
  return /import\(\s*["'][^"']*\/scope["']\s*\)/.test(src); // dynamic import
}

const violations = (allowed: Record<string, string>, test: (src: string) => boolean) =>
  files.filter((f) => !(f in allowed) && test(read(f)));

describe("data access rules", () => {
  it("scans the source tree", () => {
    expect(files.length).toBeGreaterThan(30);
    expect(files).toContain("src/lib/appwrite/scope.ts");
  });

  it("A: raw table access only in the data layer", () => {
    expect(violations(RAW_ACCESS_ALLOWED, (s) => RAW_ROW_CALL.test(s))).toEqual([]);
  });

  it("B: cross-business lookups only where needed", () => {
    expect(violations(SYSTEM_IMPORT_ALLOWED, (s) => /from ["'](@\/lib\/appwrite|\.)\/system["']/.test(s))).toEqual([]);
  });

  it("C: BusinessScope created from an ID only where the ID is trusted", () => {
    expect(violations(NEW_SCOPE_ALLOWED, importsScopeClass)).toEqual([]);
  });

  it("C: detects the scope class however it's imported", () => {
    expect(importsScopeClass('import { BusinessScope as BS } from "@/lib/appwrite/scope";')).toBe(true);
    expect(importsScopeClass('import { NotFoundError, BusinessScope } from "./scope";')).toBe(true);
    expect(importsScopeClass('const m = await import("@/lib/appwrite/scope");')).toBe(true);
    expect(importsScopeClass('import { NotFoundError, type BusinessScope } from "@/lib/appwrite/scope";')).toBe(false);
    expect(importsScopeClass('import type { BusinessScope } from "./scope";')).toBe(false);
  });

  it("D: dashboard code never uses the raw database client", () => {
    const dashboard = files.filter((f) => f.startsWith("src/app/dashboard/"));
    expect(dashboard.length).toBeGreaterThan(5);
    expect(dashboard.filter((f) => /from ["']@\/lib\/appwrite\/(server|system)["']/.test(read(f)))).toEqual([]);
  });

  it("allowlists don't contain stale entries", () => {
    for (const f of [...Object.keys(RAW_ACCESS_ALLOWED), ...Object.keys(SYSTEM_IMPORT_ALLOWED), ...Object.keys(NEW_SCOPE_ALLOWED)])
      expect(files, `${f} is allowlisted but doesn't exist`).toContain(f);
  });
});
