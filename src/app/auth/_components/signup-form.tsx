"use client";

import { useActionState } from "react";
import { signUp, type AuthState } from "../actions";
import { FormError, inputClass, primaryButton } from "./auth-shell";

export function SignupForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(signUp, null);
  return (
    <form action={action} className="space-y-4">
      <FormError message={state?.error} />
      <label className="block space-y-1">
        <span className="text-sm font-medium">Your name</span>
        <input name="name" autoComplete="name" required maxLength={128} className={inputClass} />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium">Email</span>
        <input name="email" type="email" autoComplete="email" required defaultValue={state?.email} className={inputClass} />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium">Password</span>
        <input name="password" type="password" autoComplete="new-password" required minLength={8} className={inputClass} />
        <span className="text-xs text-neutral-500">At least 8 characters</span>
      </label>
      <button disabled={pending} className={primaryButton}>
        {pending ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}
