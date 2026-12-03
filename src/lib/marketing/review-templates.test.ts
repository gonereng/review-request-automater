import { describe, expect, it } from "vitest";
import { smsSegments, TEMPLATE_LIMITS, templateErrors } from "@/lib/sender/templates";
import { previewTemplate, REVIEW_TEMPLATES } from "./review-templates";

const sample = { first_name: "Christopher", business: "Joe's Plumbing & Heating", link: "https://reviews.example.com/r/AbCdEfGhIjKlMnOp" };

describe("review request templates", () => {
  it("have unique ids", () => {
    expect(new Set(REVIEW_TEMPLATES.map((t) => t.id)).size).toBe(REVIEW_TEMPLATES.length);
  });

  it("can be pasted into the app's message settings unchanged", () => {
    for (const t of REVIEW_TEMPLATES.filter((t) => t.channel !== "in_person")) {
      const max = t.channel === "sms" ? TEMPLATE_LIMITS.sms : TEMPLATE_LIMITS.emailBody;
      expect(templateErrors(t.body, { requireLink: true, maxLength: max }), t.id).toEqual([]);
      if (t.subject) expect(templateErrors(t.subject, { requireLink: false, maxLength: TEMPLATE_LIMITS.emailSubject }), t.id).toEqual([]);
    }
  });

  it("keep texts cheap: GSM-7 and at most 2 segments with a long name, link and STOP notice", () => {
    for (const t of REVIEW_TEMPLATES.filter((t) => t.channel === "sms")) {
      const seg = smsSegments(`${previewTemplate(t.body, sample)} Reply STOP to opt out.`);
      expect(seg.encoding, t.id).toBe("GSM-7");
      expect(seg.segments, t.id).toBeLessThanOrEqual(2);
    }
  });

  it("preview fills placeholders and falls back to examples", () => {
    expect(previewTemplate("Hi {first_name} from {business}: {link}", { first_name: " ", business: "", link: "" })).toBe(
      "Hi Sarah from Joe's Plumbing: https://g.page/r/CRk7xYz123AbEBM/review",
    );
    expect(previewTemplate("{first_name}", { ...sample, first_name: "Ann" })).toBe("Ann");
  });
});
