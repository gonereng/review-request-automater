import { describe, expect, it } from "vitest";
import { isPlaceholder, unfilledPlaceholders } from "./operator";

describe("legal placeholders", () => {
  it("recognises bracketed values only", () => {
    expect(isPlaceholder("[CONTACT EMAIL]")).toBe(true);
    expect(isPlaceholder("hello@example.com")).toBe(false);
    expect(isPlaceholder("")).toBe(false);
  });
  it("lists unfilled values with their path, including nested ones", () => {
    const list = unfilledPlaceholders({ email: "[CONTACT EMAIL]", country: "Germany", hosting: { provider: "[HOSTING]", location: "Germany" } });
    expect(list).toEqual(["email: [CONTACT EMAIL]", "hosting.provider: [HOSTING]"]);
  });
});
