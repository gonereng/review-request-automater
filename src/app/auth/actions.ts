"use server";

import { redirect } from "next/navigation";
import { ID, OAuthProvider } from "node-appwrite";
import { z } from "zod";
import { authErrorMessage, safeNext } from "@/lib/auth/helpers";
import { explainOAuthStartFailure } from "@/lib/auth/oauth-diagnostics";
import { checkRateLimits } from "@/lib/auth/rate-limit";
import { adminAccount, appUrl, clientIp, destroySession, setSessionCookie } from "@/lib/auth/session";

export type AuthState = { error?: string; sent?: boolean; email?: string } | null;

const MIN = 60_000;
const TOO_MANY = "Too many attempts. Please wait a few minutes and try again.";
const emailSchema = z.email().max(254);
const str = (form: FormData, k: string) => String(form.get(k) ?? "").trim();
const callbackUrl = (next: string) => `${appUrl()}/auth/callback?next=${encodeURIComponent(next)}`;

export async function signIn(_prev: AuthState, form: FormData): Promise<AuthState> {
  const email = str(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  const next = safeNext(form.get("next"));
  if (!emailSchema.safeParse(email).success || !password) return { error: "Enter your email and password.", email };

  const ip = await clientIp();
  if (!(await checkRateLimits([{ key: `signin:ip:${ip}`, limit: 30, windowMs: 15 * MIN }, { key: `signin:email:${email}`, limit: 8, windowMs: 15 * MIN }])).ok)
    return { error: TOO_MANY, email };

  try {
    const session = await (await adminAccount()).createEmailPasswordSession({ email, password });
    await setSessionCookie(session);
  } catch (err) {
    return { error: authErrorMessage(err, "signin"), email };
  }
  redirect(next);
}

const signUpSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(128),
  email: emailSchema,
  password: z.string().min(8, "Passwords need at least 8 characters.").max(256),
});

export async function signUp(_prev: AuthState, form: FormData): Promise<AuthState> {
  const parsed = signUpSchema.safeParse({ name: str(form, "name"), email: str(form, "email").toLowerCase(), password: form.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message, email: str(form, "email") };
  const { name, email, password } = parsed.data;

  if (!(await checkRateLimits([{ key: `signup:ip:${await clientIp()}`, limit: 10, windowMs: 60 * MIN }])).ok) return { error: TOO_MANY, email };

  try {
    const account = await adminAccount();
    await account.create({ userId: ID.unique(), email, password, name });
    await setSessionCookie(await account.createEmailPasswordSession({ email, password }));
  } catch (err) {
    return { error: authErrorMessage(err, "signup"), email };
  }
  redirect("/onboarding");
}

/** Works for new and existing users: Appwrite creates the account on first use. */
export async function sendMagicLink(_prev: AuthState, form: FormData): Promise<AuthState> {
  const email = str(form, "email").toLowerCase();
  if (!emailSchema.safeParse(email).success) return { error: "Enter a valid email address.", email };

  const ip = await clientIp();
  if (!(await checkRateLimits([{ key: `link:ip:${ip}`, limit: 10, windowMs: 15 * MIN }, { key: `link:email:${email}`, limit: 3, windowMs: 15 * MIN }])).ok)
    return { error: TOO_MANY, email };

  try {
    await (await adminAccount()).createMagicURLToken({ userId: ID.unique(), email, url: callbackUrl(safeNext(form.get("next"))) });
  } catch (err) {
    console.error("Magic link failed", err);
    return { error: authErrorMessage(err, "link"), email };
  }
  return { sent: true, email };
}

export async function signInWithGoogle(form: FormData) {
  const success = callbackUrl(safeNext(form.get("next")));
  const failure = `${appUrl()}/login?error=oauth`;
  let url: string;
  try {
    url = await (await adminAccount()).createOAuth2Token({ provider: OAuthProvider.Google, success, failure });
  } catch (err) {
    // Usually a setup problem (redirect hostname not allowed, provider disabled). Log the real reason.
    const details = await explainOAuthStartFailure({
      endpoint: process.env.APPWRITE_ENDPOINT ?? "",
      projectId: process.env.APPWRITE_PROJECT_ID ?? "",
      apiKey: process.env.APPWRITE_API_KEY ?? "",
      provider: OAuthProvider.Google,
      success,
      failure,
    });
    console.error(`Google sign-in could not start (${(err as Error).message}). ${details}`);
    redirect("/login?error=oauth_setup");
  }
  redirect(url);
}

export async function signOut() {
  await destroySession();
  redirect("/login");
}
