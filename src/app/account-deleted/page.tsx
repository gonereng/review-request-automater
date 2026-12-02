import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "../auth/_components/auth-shell";

export const metadata: Metadata = { title: "Account deleted · Review Requests", robots: { index: false } };

export default function AccountDeletedPage() {
  return (
    <AuthShell title="Your account has been deleted" subtitle="Thanks for trying Review Requests.">
      <p className="text-sm text-neutral-600">
        Your business, its customers and review requests, your API keys and your login have been removed. No more review requests will be sent.
      </p>
      <Link href="/" className="block rounded-md bg-primary px-4 py-2.5 text-center font-medium text-white hover:bg-primary-hover">
        Back to the homepage
      </Link>
    </AuthShell>
  );
}
