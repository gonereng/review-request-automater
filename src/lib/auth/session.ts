import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { Account, AppwriteException, Client, Users, type Models } from "node-appwrite";

import { SESSION_COOKIE } from "./constants";

export { SESSION_COOKIE };

function env(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name} (see .env.example)`);
  return v;
}

export const appUrl = () => env("PUBLIC_APP_URL").replace(/\/$/, "");

/** Client IP as reported by the host/proxy. Used for rate limiting and session device info. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/**
 * Admin Account client (API key), needed to create sessions server-side: only API-key requests
 * get the session secret back. Created per request and tagged with the visitor's IP and user
 * agent so Appwrite records the right device for the session.
 */
export async function adminAccount(): Promise<Account> {
  const h = await headers();
  const client = new Client().setEndpoint(env("APPWRITE_ENDPOINT")).setProject(env("APPWRITE_PROJECT_ID")).setKey(env("APPWRITE_API_KEY"));
  const ua = h.get("user-agent");
  if (ua) client.setForwardedUserAgent(ua);
  const ip = await clientIp();
  if (ip !== "unknown") client.setForwardedIP(ip);
  return new Account(client);
}

function sessionAccount(secret: string): Account {
  return new Account(new Client().setEndpoint(env("APPWRITE_ENDPOINT")).setProject(env("APPWRITE_PROJECT_ID")).setSession(secret));
}

/** Stores the session secret in an httpOnly cookie. Only callable from server actions / route handlers. */
export async function setSessionCookie(session: Models.Session) {
  (await cookies()).set(SESSION_COOKIE, session.secret, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax", // lax: the cookie must survive the top-level redirect back from Google / the magic link
    path: "/",
    expires: new Date(session.expire),
  });
}

/** The signed-in user, or null. Cached per request. */
export const getCurrentUser = cache(async (): Promise<Models.User | null> => {
  const secret = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!secret) return null;
  try {
    return await sessionAccount(secret).get();
  } catch (err) {
    if (err instanceof AppwriteException && (err.code === 401 || err.code === 404)) return null; // expired or revoked
    throw err;
  }
});

export async function requireUser(): Promise<Models.User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Permanently deletes a user's login (and all their sessions). Already deleted is fine. */
export async function deleteUserLogin(userId: string): Promise<void> {
  const users = new Users(new Client().setEndpoint(env("APPWRITE_ENDPOINT")).setProject(env("APPWRITE_PROJECT_ID")).setKey(env("APPWRITE_API_KEY")));
  try {
    await users.delete({ userId });
  } catch (err) {
    if (!(err instanceof AppwriteException && err.code === 404)) throw err;
  }
}

/** Ends the Appwrite session (best effort) and clears the cookie. */
export async function destroySession() {
  const store = await cookies();
  const secret = store.get(SESSION_COOKIE)?.value;
  if (secret) await sessionAccount(secret).deleteSession({ sessionId: "current" }).catch(() => {});
  store.delete(SESSION_COOKIE);
}
