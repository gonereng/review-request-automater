import { redirect } from "next/navigation";
import { safeNext } from "@/lib/auth/helpers";
import { getCurrentUser } from "@/lib/auth/session";
import { AuthShell, Divider, FormError } from "../auth/_components/auth-shell";
import { GoogleButton } from "../auth/_components/google-button";
import { LoginForms, SignupLink } from "../auth/_components/login-forms";

export const metadata = { title: "Sign in · Review Requests", robots: { index: false } };

const ERRORS: Record<string, string> = {
  oauth: "Google sign-in was cancelled or didn't work. Please try again.",
  oauth_setup: "Google sign-in isn't available right now. Please use your email instead.",
  link: "That sign-in link is invalid or has expired. Request a new one below.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next: rawNext, error } = await searchParams;
  const next = safeNext(rawNext);
  if (await getCurrentUser()) redirect(next);

  return (
    <AuthShell title="Sign in" footer={<SignupLink />}>
      <FormError message={error ? ERRORS[error] : undefined} />
      <GoogleButton next={next} />
      <Divider />
      <LoginForms next={next} />
    </AuthShell>
  );
}
