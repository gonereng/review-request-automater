import { z } from "zod";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : undefined));

/**
 * The raw shape every intake source produces (manual form, CSV row, webhook body).
 * Normalization (phone → E.164, date parsing) happens afterwards in ingest.
 */
export const eventInputSchema = z
  .object({
    customerName: z.string().trim().min(1, "is required").max(120),
    phone: optionalText(40),
    email: optionalText(254).pipe(z.email("is not a valid email").optional()),
    smsConsent: z.boolean().default(false),
    /** ISO 8601 string or Date. Defaults to "now". */
    completedAt: z.union([z.string().trim(), z.date()]).optional().nullable(),
    /** Your system's ID for the job/invoice/payment — used to ignore duplicates. */
    externalId: optionalText(100),
    staffName: optionalText(100),
    serviceType: optionalText(100),
  })
  .refine((v) => v.phone || v.email, {
    message: "phone or email is required",
    path: ["phone"],
  });

export type EventInput = z.infer<typeof eventInputSchema>;

export function formatZodErrors(error: z.ZodError): string[] {
  return error.issues.map((i) => (i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message));
}
