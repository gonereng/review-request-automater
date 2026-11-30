import { recordClick } from "@/lib/appwrite/repo";
import { BusinessScope } from "@/lib/appwrite/scope";
import { adminTables } from "@/lib/appwrite/server";
import { findRequestByToken, getBusinessById } from "@/lib/appwrite/system";
import { businessIdFromTestToken } from "@/lib/sender/test-send";

/** Link previewers and email security scanners open links without a human — don't count those. */
const BOT_UA = /bot|crawl|spider|preview|facebookexternalhit|slack|whatsapp|telegram|skype|discord|scanner|safelinks|proofpoint|mimecast|barracuda|headless/i;

/** Tracked review link: record the first click, then send the customer to the Google review page. */
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = adminTables();

  // Links in test messages: same destination, nothing recorded.
  const testBusinessId = businessIdFromTestToken(token);
  if (testBusinessId) {
    const b = /^[A-Za-z0-9_-]{1,36}$/.test(testBusinessId) ? await getBusinessById(db, testBusinessId) : null;
    return b ? Response.redirect(b.googleReviewUrl, 302) : new Response("This link is not valid.", { status: 404 });
  }

  const request = await findRequestByToken(db, token);
  const business = request ? await getBusinessById(db, request.businessId) : null;
  if (!request || !business) return new Response("This link is not valid.", { status: 404 });

  const isBot = BOT_UA.test(req.headers.get("user-agent") ?? "") || req.method === "HEAD";
  if (!request.clickedAt && !isBot) {
    await recordClick(new BusinessScope(db, request.businessId), request.id).catch((e) => console.error("Failed to record click", e));
  }
  return Response.redirect(business.googleReviewUrl, 302);
}
