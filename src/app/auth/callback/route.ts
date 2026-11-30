import { NextResponse, type NextRequest } from "next/server";
import { authErrorMessage, safeNext } from "@/lib/auth/helpers";
import { adminAccount, appUrl, setSessionCookie } from "@/lib/auth/session";

/**
 * Landing point for magic links and Google sign-in. Appwrite appends ?userId=…&secret=…,
 * which we exchange for a session and store in our httpOnly cookie.
 */
export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get("userId");
  const secret = req.nextUrl.searchParams.get("secret");
  const next = safeNext(req.nextUrl.searchParams.get("next"));
  if (!userId || !secret) return NextResponse.redirect(new URL("/login?error=link", appUrl()));

  try {
    const session = await (await adminAccount()).createSession({ userId, secret });
    await setSessionCookie(session);
  } catch (err) {
    console.error("Auth callback failed:", authErrorMessage(err, "link"));
    return NextResponse.redirect(new URL("/login?error=link", appUrl()));
  }
  return NextResponse.redirect(new URL(next, appUrl()));
}
