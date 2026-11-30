import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCountries } from "libphonenumber-js";
import { adminTables } from "@/lib/appwrite/server";
import { getBusinessByOwner } from "@/lib/appwrite/repo";
import { requireUser } from "@/lib/auth/session";
import { AuthShell } from "../auth/_components/auth-shell";
import { OnboardingForm } from "./onboarding-form";

export const metadata = { title: "Set up your business · Review Requests" };

export default async function OnboardingPage() {
  const user = await requireUser();
  if (await getBusinessByOwner(adminTables(), user.$id)) redirect("/dashboard");

  // Guess the country from the browser language (e.g. "de-DE" → DE); the user can change it.
  const lang = (await headers()).get("accept-language") ?? "";
  const names = new Intl.DisplayNames(["en"], { type: "region" });
  const countries = getCountries()
    .map((code) => ({ code, name: names.of(code) ?? code }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const guess = lang.match(/^[a-z]{2,3}-([A-Z]{2})/)?.[1];
  const defaultCountry = countries.some((c) => c.code === guess) ? guess! : "US";

  return (
    <AuthShell title="Set up your business" subtitle={`Welcome${user.name ? `, ${user.name.split(" ")[0]}` : ""}! This takes a minute.`}>
      <OnboardingForm countries={countries} defaultCountry={defaultCountry} timezones={Intl.supportedValuesOf("timeZone")} />
    </AuthShell>
  );
}
