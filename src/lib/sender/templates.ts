import type { Business, ReviewRequest } from "@/lib/intake/types";

export const reviewLink = (appUrl: string, token: string) => `${appUrl.replace(/\/$/, "")}/r/${token}`;
/** Page with a confirm button (link scanners can't unsubscribe people by prefetching it). */
export const unsubscribeLink = (appUrl: string, token: string) => `${appUrl.replace(/\/$/, "")}/u/${token}`;
/** RFC 8058 one-click target that mail clients POST to. */
export const oneClickUnsubscribeLink = (appUrl: string, token: string) =>
  `${appUrl.replace(/\/$/, "")}/api/unsubscribe/${token}`;

function firstName(fullName: string) {
  const first = fullName.trim().split(/\s+/)[0] ?? "";
  // Don't greet "Hi MR," or "Hi 12345," — fall back to a neutral greeting.
  return /^[\p{L}'-]{2,}$/u.test(first) && !/^(mr|mrs|ms|dr)\.?$/i.test(first) ? first : "";
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function smsBody(business: Business, req: ReviewRequest, appUrl: string) {
  const name = firstName(req.customerName);
  return (
    `Hi${name ? ` ${name}` : ""}, thanks for choosing ${business.name}! ` +
    `Would you leave us a quick Google review? It really helps: ${reviewLink(appUrl, req.linkToken)} ` +
    `Reply STOP to opt out.`
  );
}

export function emailContent(business: Business, req: ReviewRequest, appUrl: string) {
  const name = firstName(req.customerName);
  const link = reviewLink(appUrl, req.linkToken);
  const unsub = unsubscribeLink(appUrl, req.linkToken);
  const greeting = name ? `Hi ${name},` : "Hi,";
  const subject = `How did we do${name ? `, ${name}` : ""}?`;

  const text = [
    greeting,
    "",
    `Thanks for choosing ${business.name}. If you have a minute, a quick Google review would mean a lot to us and helps others find us.`,
    "",
    `Leave a review: ${link}`,
    "",
    `Thank you!`,
    business.name,
    "",
    `Don't want these emails? ${unsub}`,
  ].join("\n");

  const b = escapeHtml(business.name);
  const html = `<!doctype html>
<html><body style="margin:0;padding:24px;background:#f4f4f5;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#18181b">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center">
    <table role="presentation" width="100%" style="max-width:480px;background:#ffffff;border-radius:8px;padding:32px" cellspacing="0" cellpadding="0">
      <tr><td style="font-size:16px;line-height:1.5">
        <p style="margin:0 0 16px">${escapeHtml(greeting)}</p>
        <p style="margin:0 0 24px">Thanks for choosing ${b}. If you have a minute, a quick Google review would mean a lot to us and helps others find us.</p>
        <p style="margin:0 0 24px;text-align:center">
          <a href="${link}" style="display:inline-block;background:#18181b;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:6px;font-weight:600">Leave a review</a>
        </p>
        <p style="margin:0">Thank you!<br>${b}</p>
      </td></tr>
    </table>
    <p style="font-size:12px;color:#71717a;margin:16px 0 0"><a href="${unsub}" style="color:#71717a">Unsubscribe</a></p>
  </td></tr></table>
</body></html>`;

  return {
    subject,
    text,
    html,
    // RFC 8058 one-click unsubscribe; Gmail and Yahoo require it for bulk senders.
    headers: { "List-Unsubscribe": `<${oneClickUnsubscribeLink(appUrl, req.linkToken)}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  };
}
