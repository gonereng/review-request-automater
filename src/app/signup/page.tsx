import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { AuthShell, Divider } from "../auth/_components/auth-shell";
import { GoogleButton } from "../auth/_components/google-button";
import { MagicLinkForm } from "../auth/_components/login-forms";
import { SignupForm } from "../auth/_components/signup-form";

export const metadata = { title: "Create account · Review Requests" };

export default async function SignupPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <AuthShell
      title="Create your account"
      subtitle="Start sending review requests in a few minutes."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-neutral-900 underline-offset-2 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <GoogleButton next="/onboarding" label="Sign up with Google" />
      <Divider />
      <SignupForm />
      <details className="text-sm">
        <summary className="cursor-pointer text-center text-neutral-600">Prefer no password? Get a sign-in link by email</summary>
        <div className="mt-4">
          <MagicLinkForm next="/onboarding" />
        </div>
      </details>
    </AuthShell>
  );
}
