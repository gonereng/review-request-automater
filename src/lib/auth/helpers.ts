import { AppwriteException } from "node-appwrite";

/** Only allow same-site relative paths as post-login redirects (no open redirects). */
export function safeNext(next: unknown, fallback = "/dashboard"): string {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}

/** Turns Appwrite auth errors into messages that are safe to show (no account enumeration on sign-in). */
export function authErrorMessage(err: unknown, context: "signin" | "signup" | "link"): string {
  if (!(err instanceof AppwriteException)) return "Something went wrong. Please try again.";
  switch (err.type) {
    case "user_invalid_credentials":
    case "user_blocked":
      return "Invalid email or password.";
    case "user_already_exists":
    case "user_email_already_exists":
      return "An account with this email already exists. Sign in instead, or use “Email me a sign-in link”.";
    case "password_recently_used":
    case "password_personal_data":
      return "Please choose a different password.";
    case "general_argument_invalid":
      return context === "signup" ? "Check your details: passwords need at least 8 characters." : "Please check your input.";
    case "user_invalid_token":
      return "This sign-in link is invalid or has expired. Request a new one.";
    case "general_rate_limit_exceeded":
      return "Too many attempts. Please wait a few minutes.";
    default:
      return err.code === 401 && context === "signin" ? "Invalid email or password." : "Something went wrong. Please try again.";
  }
}

const GOOGLE_REVIEW_HOSTS = ["g.page", "google.com", "goo.gl", "maps.app.goo.gl"];

/** Accepts https links on Google domains (g.page/r/…/review, search.google.com/local/writereview?placeid=…). */
export function isGoogleReviewUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && GOOGLE_REVIEW_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
}
