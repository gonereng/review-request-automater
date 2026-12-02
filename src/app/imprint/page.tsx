import type { Metadata } from "next";
import { H2, LegalShell, Mail, V } from "@/app/_legal/legal-shell";
import { operator as o } from "@/lib/legal/operator";

export const metadata: Metadata = { title: "Imprint · Review Requests" };

/** Legal notice required for German websites (§ 5 DDG, § 18 MStV). */
export default function ImprintPage() {
  return (
    <LegalShell title="Imprint" current="/imprint" showUpdated={false}>
      <p className="text-sm text-neutral-500">Legal notice (Impressum) according to § 5 of the German Digital Services Act (DDG)</p>

      <H2>Provider</H2>
      <p>
        <V v={o.companyName} />
        <br />
        <V v={o.street} />
        <br />
        <V v={o.postalCity} />
        <br />
        {o.country}
      </p>
      <p>
        Represented by: <V v={o.representative} />
      </p>

      <H2>Contact</H2>
      <p>
        Email: <Mail v={o.email} />
        {o.phone && (
          <>
            <br />
            Phone: <V v={o.phone} />
          </>
        )}
      </p>

      {o.register && (
        <>
          <H2>Register entry</H2>
          <p>
            <V v={o.register} />
          </p>
        </>
      )}

      {o.vatId && (
        <>
          <H2>VAT ID</H2>
          <p>
            VAT identification number according to § 27a of the German VAT Act: <V v={o.vatId} />
          </p>
        </>
      )}

      <H2>Responsible for content</H2>
      <p>
        Responsible according to § 18 (2) of the German Interstate Media Treaty (MStV): <V v={o.contentResponsible} />
      </p>

      <H2>Dispute resolution</H2>
      <p>
        Our services are offered to businesses only. We are neither obliged nor willing to take part in dispute resolution proceedings before a consumer
        arbitration board.
      </p>
    </LegalShell>
  );
}
