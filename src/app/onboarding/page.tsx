import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { adminTables } from "@/lib/appwrite/server";
import { getBusinessByOwner } from "@/lib/appwrite/repo";
import { requireUser } from "@/lib/auth/session";
import { countryOptions, timezoneOptions } from "@/lib/business/validation";
import { AuthShell } from "../auth/_components/auth-shell";
import { OnboardingForm } from "./onboarding-form";

export const metadata = { title: "Set up your business · Review Requests" };

export default async function OnboardingPage() {
  const user = await requireUser();
  if (await getBusinessByOwner(adminTables(), user.$id)) redirect("/dashboard");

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
