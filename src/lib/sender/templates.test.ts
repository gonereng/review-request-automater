import { describe, expect, it } from "vitest";
import { emailContent, fillTemplate, smsBody, smsSegments, templateErrors } from "./templates";

const req = { customerName: "Ann Lee", linkToken: "tok" };
const noName = { customerName: "Dr. Smith", linkToken: "tok" };
const app = "https://app.test";

describe("fillTemplate", () => {
  it("cleans up punctuation when there's no first name", () => {
    const v = { first_name: "", business: "Joe's", link: "L" };
    expect(fillTemplate("Hi {first_name}, thanks!", v)).toBe("Hi, thanks!");
    expect(fillTemplate("How did we do, {first_name}?", v)).toBe("How did we do?");
    expect(fillTemplate("Thanks {first_name} for visiting", v)).toBe("Thanks for visiting");
  });
  it("doesn't re-expand placeholders inside values", () => {
    expect(fillTemplate("{business}: {link}", { first_name: "A", business: "{link}", link: "L" })).toBe("{link}: L");
  });
});

describe("templateErrors", () => {
  it("validates placeholders, link and length", () => {
    expect(templateErrors("Hi {first_name} {link}", { requireLink: true, maxLength: 480 })).toEqual([]);
    expect(templateErrors("Hi {name}", { requireLink: true, maxLength: 480 })).toEqual(["has unknown placeholder {name}", "must contain {link}"]);
    expect(templateErrors("x".repeat(10), { requireLink: false, maxLength: 5 })).toEqual(["is too long (max 5 characters)"]);
    expect(templateErrors("  ", { requireLink: false, maxLength: 5 })).toEqual(["can't be empty"]);
  });
});

describe("custom templates", () => {
  it("uses the owner's SMS text and adds the STOP notice once", () => {
    const b = { name: "Joe's", smsTemplate: "Thanks {first_name}! Review us: {link}" };
    expect(smsBody(b, req, app)).toBe("Thanks Ann! Review us: https://app.test/r/tok Reply STOP to opt out.");
    expect(smsBody({ ...b, smsTemplate: "Review: {link} Text STOP to end" }, req, app)).toBe("Review: https://app.test/r/tok Text STOP to end");
  });

  it("renders a custom email with the button where {link} stands alone", () => {
    const c = emailContent({ name: "Joe's", emailSubject: "Quick favor, {first_name}?", emailBody: "Hey {first_name}!\n\n{link}\n\nCheers,\n{business}" }, noName, app);
    expect(c.subject).toBe("Quick favor?");
    expect(c.text).toBe("Hey!\n\nLeave a review: https://app.test/r/tok\n\nCheers,\nJoe's\n\nDon't want these emails? https://app.test/u/tok");
    expect(c.html).toContain("Cheers,<br>Joe&#39;s");
    expect(c.html).toContain(">Leave a review</a>");
  });

  it("adds the button when the body has no {link}, and escapes owner text", () => {
    const c = emailContent({ name: "A", emailBody: "<b>Thanks</b> {first_name}" }, req, app);
    expect(c.html).toContain("&lt;b&gt;Thanks&lt;/b&gt; Ann");
    expect(c.html).toContain(">Leave a review</a>");
  });

  it("turns an inline {link} into a text link", () => {
    const c = emailContent({ name: "A", emailBody: "Review us here: {link} thanks" }, req, app);
    expect(c.html).toContain('Review us here: <a href="https://app.test/r/tok" style="color:#18181b">https://app.test/r/tok</a> thanks');
  });
});

describe("smsSegments", () => {
  it("counts GSM-7 and UCS-2 segments", () => {
    expect(smsSegments("a".repeat(160))).toEqual({ encoding: "GSM-7", length: 160, segments: 1 });
    expect(smsSegments("a".repeat(161)).segments).toBe(2);
    expect(smsSegments("€".repeat(80))).toMatchObject({ length: 160, segments: 1 });
    expect(smsSegments("Thanks 🙏")).toMatchObject({ encoding: "UCS-2", segments: 1 });
    expect(smsSegments("ł".repeat(71)).segments).toBe(2);
  });
});
