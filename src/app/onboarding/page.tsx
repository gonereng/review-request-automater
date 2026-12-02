import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { findCurrentBusiness } from "@/lib/auth/current-business";
import { requireUser } from "@/lib/auth/session";
import { countryOptions, timezoneOptions } from "@/lib/business/validation";
import { AuthShell } from "../auth/_components/auth-shell";
import { OnboardingForm } from "./onboarding-form";

export const metadata = { title: "Set up your business · Review Requests", robots: { index: false } };

export default async function OnboardingPage() {
  const user = await requireUser();
  if (await findCurrentBusiness()) redirect("/dashboard");

  // Guess the country from the browser language (e.g. "de-DE" → DE); the user can change it.
  const lang = (await headers()).get("accept-language") ?? "";
  const countries = countryOptions();
  const guess = lang.match(/^[a-z]{2,3}-([A-Z]{2})/)?.[1];
  const defaultCountry = countries.some((c) => c.code === guess) ? guess! : "US";

  return (
    <AuthShell title="Set up your business" subtitle={`Welcome${user.name ? `, ${user.name.split(" ")[0]}` : ""}! This takes a minute.`}>
      <OnboardingForm countries={countries} defaultCountry={defaultCountry} timezones={timezoneOptions()} />
    </AuthShell>
  );
}
