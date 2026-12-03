import { describe, expect, it } from "vitest";
import { smsSegments, TEMPLATE_LIMITS, templateErrors } from "@/lib/sender/templates";
import { COMPETITORS } from "./competitors";
import { INDUSTRIES } from "./industries";
import { previewTemplate } from "./review-templates";

const sample = { first_name: "Christopher", business: "Riverside Heating & Air", link: "https://reviews.example.com/r/AbCdEfGhIjKlMnOp" };

describe("industry pages", () => {
  it("have unique, URL-safe slugs", () => {
    expect(new Set(INDUSTRIES.map((i) => i.slug)).size).toBe(INDUSTRIES.length);
    for (const i of INDUSTRIES) expect(i.slug).toMatch(/^[a-z0-9-]+$/);
  });

  it("templates can be pasted into Settings unchanged", () => {
    for (const i of INDUSTRIES) {
      expect(templateErrors(i.sms, { requireLink: true, maxLength: TEMPLATE_LIMITS.sms }), i.slug).toEqual([]);
      expect(templateErrors(i.emailBody, { requireLink: true, maxLength: TEMPLATE_LIMITS.emailBody }), i.slug).toEqual([]);
      expect(templateErrors(i.emailSubject, { requireLink: false, maxLength: TEMPLATE_LIMITS.emailSubject }), i.slug).toEqual([]);
    }
  });

  it("texts stay GSM-7 and within 2 messages", () => {
    for (const i of INDUSTRIES) {
      const seg = smsSegments(`${previewTemplate(i.sms, sample)} Reply STOP to opt out.`);
      expect(seg.encoding, i.slug).toBe("GSM-7");
      expect(seg.segments, i.slug).toBeLessThanOrEqual(2);
    }
  });
});

describe("competitor facts", () => {
  it("each have a source, a check date and no empty fields", () => {
    for (const c of COMPETITORS) {
      expect(c.source, c.slug).toMatch(/^https:\/\//);
      expect(c.checkedOnIso, c.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(c.slug).toMatch(/^[a-z0-9-]+$/);
      expect(c.chooseThemIf.length, c.slug).toBeGreaterThan(0);
    }
  });

  it("are re-checked at least every 6 months", () => {
    const oldest = Math.min(...COMPETITORS.map((c) => Date.parse(c.checkedOnIso)));
    const ageDays = (Date.now() - oldest) / 86_400_000;
    expect(ageDays, "Re-check competitor pricing pages and update competitors.ts and docs/competitor-facts.md").toBeLessThan(183);
  });
});
