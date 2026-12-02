/**
 * Who operates Review Requests — used by the privacy policy, terms and imprint.
 *
 * Replace every value in [BRACKETS] before going live. Unfilled values are highlighted on the
 * pages, and `npm run legal:check` lists them. Set an optional field to "" to hide it.
 */
export const operator = {
  /** Full legal name including legal form, e.g. "Example GmbH" or "Jane Doe (sole proprietor)". */
  companyName: "[COMPANY NAME AND LEGAL FORM]",
  /** Managing director(s) or owner; for the imprint. */
  representative: "[MANAGING DIRECTOR / OWNER]",
  street: "[STREET AND NUMBER]",
  postalCity: "[POSTAL CODE AND CITY]",
  country: "Germany",
  email: "[CONTACT EMAIL]",
  /** Optional, but the imprint needs a second fast way of contact besides email; a phone number is the usual one. */
  phone: "[PHONE NUMBER]",
  /** Optional: commercial register court and number, e.g. "Amtsgericht Berlin-Charlottenburg, HRB 123456". */
  register: "[COMMERCIAL REGISTER AND NUMBER — or empty if not registered]",
  /** Optional: VAT ID (USt-IdNr.). */
  vatId: "[VAT ID — or empty if none]",
  /** Person responsible for content under § 18 (2) MStV (name and address). */
  contentResponsible: "[NAME, ADDRESS AS ABOVE]",
  /** Data protection authority of your German federal state. */
  supervisoryAuthority: "[DATA PROTECTION AUTHORITY OF YOUR FEDERAL STATE]",
  hosting: {
    /** The company that runs your server, e.g. "Hetzner Online GmbH, Industriestr. 25, 91710 Gunzenhausen, Germany". */
    provider: "[HOSTING PROVIDER, ADDRESS]",
    location: "[SERVER LOCATION, e.g. Germany]",
  },
  /** Region of your Appwrite Cloud project, shown in the Appwrite console, e.g. "Frankfurt, Germany". */
  appwriteRegion: "[APPWRITE CLOUD REGION]",
} as const;

export const LEGAL_LAST_UPDATED = "December 2, 2026";

export const isPlaceholder = (value: string) => /^\[.*\]$/.test(value.trim());

/** Every value still in [BRACKETS], with its path, for the pre-launch check. */
export function unfilledPlaceholders(obj: Record<string, unknown> = operator, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") return isPlaceholder(value) ? [`${path}: ${value}`] : [];
    if (value && typeof value === "object") return unfilledPlaceholders(value as Record<string, unknown>, path);
    return [];
  });
}
