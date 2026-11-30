import type { Business, ReviewRequest } from "@/lib/intake/types";

export const reviewLink = (appUrl: string, token: string) => `${appUrl.replace(/\/$/, "")}/r/${token}`;
/** Page with a confirm button (link scanners can't unsubscribe people by prefetching it). */
export const unsubscribeLink = (appUrl: string, token: string) => `${appUrl.replace(/\/$/, "")}/u/${token}`;
/** RFC 8058 one-click target that mail clients POST to. */
export const oneClickUnsubscribeLink = (appUrl: string, token: string) =>
  `${appUrl.replace(/\/$/, "")}/api/unsubscribe/${token}`;

// ---- Editable templates -----------------------------------------------------------------

export const PLACEHOLDERS = ["first_name", "business", "link"] as const;
export type Placeholder = (typeof PLACEHOLDERS)[number];

/** Kept under one SMS segment (160 chars) for typical names, with the link and STOP notice. */
export const DEFAULT_SMS_TEMPLATE = "Hi {first_name}, thanks for choosing {business}! Would you leave us a Google review? {link}";
export const DEFAULT_EMAIL_SUBJECT = "How did we do, {first_name}?";
export const DEFAULT_EMAIL_BODY = [
  "Hi {first_name},",
  "",
  "Thanks for choosing {business}. If you have a minute, a quick Google review would mean a lot to us and helps others find us.",
  "",
  "{link}",
  "",
  "Thank you!",
  "{business}",
].join("\n");

export const TEMPLATE_LIMITS = { sms: 480, emailSubject: 150, emailBody: 2000 };
const STOP_NOTICE = "Reply STOP to opt out.";

/** Problems with a template the owner typed, or [] if it's fine. */
export function templateErrors(template: string, opts: { requireLink: boolean; maxLength: number }): string[] {
  const errors: string[] = [];
  if (!template.trim()) errors.push("can't be empty");
  if (template.length > opts.maxLength) errors.push(`is too long (max ${opts.maxLength} characters)`);
  const unknown = [...template.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]).filter((p) => !(PLACEHOLDERS as readonly string[]).includes(p));
  if (unknown.length) errors.push(`has unknown placeholder${unknown.length > 1 ? "s" : ""} ${unknown.map((u) => `{${u}}`).join(", ")}`);
  if (opts.requireLink && !template.includes("{link}")) errors.push("must contain {link}");
  return errors;
}

export function firstName(fullName: string) {
  const first = fullName.trim().split(/\s+/)[0] ?? "";
  // Don't greet "Hi MR," or "Hi 12345," — fall back to a neutral greeting.
  return /^[\p{L}'-]{2,}$/u.test(first) && !/^(mr|mrs|ms|dr)\.?$/i.test(first) ? first : "";
}

/**
 * Fills placeholders in one pass (values are never re-scanned, so a business called "{link}"
 * stays literal). When there's no first name, "Hi {first_name}," becomes "Hi," and
 * "How did we do, {first_name}?" becomes "How did we do?".
 */
export function fillTemplate(template: string, values: Record<Placeholder, string>): string {
  const filled = template.replace(/\{(first_name|business|link)\}/g, (_, key: Placeholder) => values[key]);
  if (values.first_name) return filled;
  return filled
    .replace(/,[ \t]*([!?.])/g, "$1")
    .replace(/[ \t]+([,!?.])/g, "$1")
    .replace(/[ \t]{2,}/g, " ");
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

type BusinessTemplates = Pick<Business, "name"> & Partial<Pick<Business, "smsTemplate" | "emailSubject" | "emailBody">>;

export function smsBody(business: BusinessTemplates, req: Pick<ReviewRequest, "customerName" | "linkToken">, appUrl: string) {
  const text = fillTemplate(business.smsTemplate || DEFAULT_SMS_TEMPLATE, {
    first_name: firstName(req.customerName),
    business: business.name,
    link: reviewLink(appUrl, req.linkToken),
  }).trim();
  // Carriers expect opt-out instructions; add them unless the owner already wrote them.
  return /\bSTOP\b/.test(text) ? text : `${text} ${STOP_NOTICE}`;
}

const BUTTON_STYLE =
  "display:inline-block;background:#18181b;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:6px;font-weight:600";

export function emailContent(business: BusinessTemplates, req: Pick<ReviewRequest, "customerName" | "linkToken">, appUrl: string) {
  const link = reviewLink(appUrl, req.linkToken);
  const unsub = unsubscribeLink(appUrl, req.linkToken);
  const values = { first_name: firstName(req.customerName), business: business.name, link };
  const subject = fillTemplate(business.emailSubject || DEFAULT_EMAIL_SUBJECT, values).replace(/\s+/g, " ").trim();
  let body = business.emailBody || DEFAULT_EMAIL_BODY;
  // Every email gets the button; if the owner removed {link}, put it after their text.
  if (!body.includes("{link}")) body = `${body.trimEnd()}\n\n{link}`;

  const paragraphs = body.trim().split(/\n\s*\n/);
  const textParts: string[] = [];
  const htmlParts: string[] = [];
  for (const para of paragraphs) {
    if (para.trim() === "{link}") {
      // A paragraph that is just {link} becomes the button.
      textParts.push(`Leave a review: ${link}`);
      htmlParts.push(`<p style="margin:0 0 24px;text-align:center"><a href="${link}" style="${BUTTON_STYLE}">Leave a review</a></p>`);
      continue;
    }
    textParts.push(fillTemplate(para, values));
    // Escape the owner's text, then turn an inline {link} into a link.
    const html = para
      .split("{link}")
      .map((chunk) => escapeHtml(fillTemplate(chunk, { ...values, link: "" })))
      .join(`<a href="${link}" style="color:#18181b">${escapeHtml(link)}</a>`)
      .replace(/\n/g, "<br>");
    htmlParts.push(`<p style="margin:0 0 16px">${html}</p>`);
  }
  textParts.push(`Don't want these emails? ${unsub}`);

  const html = `<!doctype html>
<html><body style="margin:0;padding:24px;background:#f4f4f5;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#18181b">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
    <table role="presentation" width="100%" style="max-width:480px;background:#ffffff;border-radius:8px;padding:32px" cellspacing="0" cellpadding="0">
      <tr><td style="font-size:16px;line-height:1.5">
        ${htmlParts.join("\n        ")}
      </td></tr>
    </table>
    <p style="font-size:12px;color:#71717a;margin:16px 0 0"><a href="${unsub}" style="color:#71717a">Unsubscribe</a></p>
  </td></tr></table>
</body></html>`;

  return {
    subject,
    text: textParts.join("\n\n"),
    html,
    // RFC 8058 one-click unsubscribe; Gmail and Yahoo require it for bulk senders.
    headers: { "List-Unsubscribe": `<${oneClickUnsubscribeLink(appUrl, req.linkToken)}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  };
}

// ---- SMS length -------------------------------------------------------------------------

// GSM-7 basic + extension characters. Anything else (emoji, many accented letters) forces UCS-2.
const GSM7 = new Set(
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà",
);
const GSM7_EXT = new Set("^{}\\[~]|€");

/** How many SMS segments a message uses (each segment is billed separately). */
export function smsSegments(text: string): { encoding: "GSM-7" | "UCS-2"; length: number; segments: number } {
  const chars = [...text];
  if (chars.every((c) => GSM7.has(c) || GSM7_EXT.has(c))) {
    const length = chars.reduce((n, c) => n + (GSM7_EXT.has(c) ? 2 : 1), 0);
    return { encoding: "GSM-7", length, segments: length <= 160 ? 1 : Math.ceil(length / 153) };
  }
  const length = text.length; // UTF-16 code units
  return { encoding: "UCS-2", length, segments: length <= 70 ? 1 : Math.ceil(length / 67) };
}
