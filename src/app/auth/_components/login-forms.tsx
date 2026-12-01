"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { sendMagicLink, signIn, type AuthState } from "../actions";
import { FormError, inputClass, primaryButton } from "./auth-shell";

export function LoginForms({ next }: { next: string }) {
  const [mode, setMode] = useState<"password" | "link">("password");
  return mode === "password" ? <PasswordForm next={next} onUseLink={() => setMode("link")} /> : <MagicLinkForm next={next} onUsePassword={() => setMode("password")} />;
}

function PasswordForm({ next, onUseLink }: { next: string; onUseLink: () => void }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signIn, null);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <FormError message={state?.error} />
      <label className="block space-y-1">
        <span className="text-sm font-medium">Email</span>
        <input name="email" type="email" autoComplete="email" required defaultValue={state?.email} className={inputClass} />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium">Password</span>
        <input name="password" type="password" autoComplete="current-password" required className={inputClass} />
      </label>
      <button disabled={pending} className={primaryButton}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <button type="button" onClick={onUseLink} className="w-full text-sm text-neutral-600 underline-offset-2 hover:underline">
        Forgot your password? Email me a sign-in link
      </button>
    </form>
  );
}

export function MagicLinkForm({ next, onUsePassword }: { next: string; onUsePassword?: () => void }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(sendMagicLink, null);
  if (state?.sent)
    return (
      <div className="space-y-2 text-center" role="status">
        <p className="font-medium">Check your email</p>
        <p className="text-sm text-neutral-600">
          We sent a sign-in link to <b>{state.email}</b>. It works for 1 hour. You can close this tab.
        </p>
      </div>
    );
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <FormError message={state?.error} />
      <label className="block space-y-1">
        <span className="text-sm font-medium">Email</span>
        <input name="email" type="email" autoComplete="email" required defaultValue={state?.email} className={inputClass} />
      </label>
      <button disabled={pending} className={primaryButton}>
        {pending ? "Sending…" : "Email me a sign-in link"}
      </button>
      {onUsePassword && (
        <button type="button" onClick={onUsePassword} className="w-full text-sm text-neutral-600 underline-offset-2 hover:underline">
          Sign in with a password instead
        </button>
      )}
    </form>
  );
}

export function SignupLink() {
  return (
    <>
      New here?{" "}
      <Link href="/signup" className="font-medium text-neutral-900 underline-offset-2 hover:underline">
        Create an account
      </Link>
    </>
  );
}
