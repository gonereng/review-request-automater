import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { AuthShell, Divider } from "../auth/_components/auth-shell";
import { GoogleButton } from "../auth/_components/google-button";
import { MagicLinkForm } from "../auth/_components/login-forms";
import { SignupForm } from "../auth/_components/signup-form";

export const metadata = {
  title: "Create your account · Review Requests",
  description: "Start your free trial: automatic Google review requests by SMS and email. No credit card needed.",
  alternates: { canonical: "/signup" },
};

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
      <p className="text-center text-xs text-neutral-500">
        By creating an account you agree to our{" "}
        <Link href="/terms" className="underline underline-offset-2 hover:text-neutral-800">
          Terms of Use
        </Link>{" "}
        and confirm that you&apos;ve read our{" "}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-neutral-800">
          Privacy Policy
        </Link>
        . Review Requests is for businesses only.
      </p>
    </AuthShell>
  );
}
