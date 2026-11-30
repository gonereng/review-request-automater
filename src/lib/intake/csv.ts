import Papa from "papaparse";
import { parseBooleanLike } from "./normalize";

export const MAX_CSV_ROWS = 2000;

type Field = "customerName" | "phone" | "email" | "smsConsent" | "completedAt" | "externalId" | "staffName" | "serviceType";

/** Lenient header matching so exports from most tools work without editing. */
const HEADER_ALIASES: Record<Field, string[]> = {
  customerName: ["name", "customer", "customername", "customer name", "full name", "fullname", "client", "client name", "patient"],
  phone: ["phone", "mobile", "cell", "phone number", "phonenumber", "mobile number", "telephone", "tel"],
  email: ["email", "e-mail", "email address", "mail"],
  smsConsent: ["sms consent", "smsconsent", "consent", "sms opt in", "sms_opt_in", "opt in", "optin", "sms ok"],
  completedAt: ["completed at", "completedat", "completed", "date", "service date", "servicedate", "visit date", "appointment date", "job date", "completed date"],
  externalId: ["external id", "externalid", "id", "job id", "invoice", "invoice id", "invoice number", "order id", "appointment id"],
  staffName: ["staff", "staff name", "technician", "employee", "provider", "server"],
  serviceType: ["service", "service type", "servicetype", "job type", "treatment"],
};

/** "E-Mail", "e_mail", "Email " and "EMAIL" all compare equal; so do "Invoice #" and "invoice". */
const canonical = (h: string) => h.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

export function mapHeaders(headers: string[]) {
  const mapping: Partial<Record<Field, string>> = {};
  const unmapped: string[] = [];
  for (const header of headers) {
    const c = canonical(header);
    const field = (Object.keys(HEADER_ALIASES) as Field[]).find(
      (f) => !mapping[f] && (HEADER_ALIASES[f].some((a) => canonical(a) === c) || canonical(f) === c),
    );
    if (field) mapping[field] = header;
    else if (header.trim()) unmapped.push(header);
  }
  return { mapping, unmapped };
}

export interface CsvParseResult {
  rows: { line: number; data: Record<string, unknown> }[];
  /** Problems with the file itself (missing columns, too many rows). Rows are empty when set. */
  fileErrors: string[];
  mapping: Partial<Record<Field, string>>;
  unmappedHeaders: string[];
}

/**
 * Turns CSV text into raw event inputs. Row-level validation is left to ingestEvent,
 * so CSV, manual and webhook entries follow exactly the same rules.
 */
export function parseCsv(text: string): CsvParseResult {
  const parsed = Papa.parse<Record<string, string>>(text.replace(/^﻿/, ""), {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
  });
  const headers = parsed.meta.fields ?? [];
  const { mapping, unmapped } = mapHeaders(headers);

  const fileErrors: string[] = [];
  if (!mapping.customerName) fileErrors.push('Missing a name column (e.g. "name" or "customer").');
  if (!mapping.phone && !mapping.email) fileErrors.push('Missing a contact column: add "phone" and/or "email".');
  if (parsed.data.length > MAX_CSV_ROWS)
    fileErrors.push(`File has ${parsed.data.length} rows; the limit is ${MAX_CSV_ROWS} per upload.`);
  if (fileErrors.length) return { rows: [], fileErrors, mapping, unmappedHeaders: unmapped };

  const rows = parsed.data.map((record, i) => {
    const get = (f: Field) => (mapping[f] ? record[mapping[f]!]?.trim() || undefined : undefined);
    return {
      line: i + 2, // +1 for header, +1 for 1-based line numbers
      data: {
        customerName: get("customerName") ?? "",
        phone: get("phone"),
        email: get("email"),
        smsConsent: parseBooleanLike(get("smsConsent")),
        completedAt: get("completedAt"),
        externalId: get("externalId"),
        staffName: get("staffName"),
        serviceType: get("serviceType"),
      },
    };
  });
  return { rows, fileErrors, mapping, unmappedHeaders: unmapped };
}
