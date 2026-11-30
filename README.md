# Review Request Automator

After a service is completed, automatically send the customer an SMS or email with a direct link to the business's Google review page.

**Stack:** Next.js (App Router) · Appwrite (TablesDB) · Twilio (SMS) · Resend (email)

## Status

| Part | State |
|---|---|
| Intake: manual entry, CSV import, webhook API | ✅ built |
| Sender (cron → Twilio / Resend) | ⏳ next |
| Click tracking + conversion dashboard | ⏳ |
| Login / multi-business auth | ⏳ (dashboard uses `DEV_BUSINESS_ID` for now) |

## How intake works

All three sources feed one pipeline, `ingestEvent()` in `src/lib/intake/ingest.ts`:

```
manual form ─┐
CSV upload  ─┼─► validate + normalize ─► dedupe ─► cooldown ─► pick channel ─► review_requests row
webhook API ─┘   (E.164 phone, dates)    (externalId)  (90 days)   (SMS needs consent)   pending + sendAt  |  skipped + reason
```

- **sendAt** = completedAt + `delayHours` (default 24), never in the past, moved into the business's sending window (default 09:00–20:00 local).
- **Duplicates:** same `externalId`, or same contact + same minute without one, are ignored. A unique index on `dedupeKey` makes this race-safe.
- **Cooldown:** customers who were asked in the last `cooldownDays` (default 90) are stored as `skipped / asked_recently`.
- **Channel:** SMS if there's a phone, SMS consent and SMS is enabled, otherwise email. Phone only without consent becomes `skipped / no_sms_consent`.
- **Too old:** services more than 30 days ago are stored as skipped (useful for back-filled CSVs).

Skipped rows are kept on purpose so the dashboard can show why someone wasn't asked.

## Setup

```bash
npm install
cp .env.example .env.local   # fill in Appwrite endpoint, project ID and API key
npm run setup:appwrite       # creates DB, tables, indexes, demo business + webhook key
# copy the printed DEV_BUSINESS_ID into .env.local
npm run dev                  # http://localhost:3000
```

## Webhook API

```bash
curl -X POST http://localhost:3000/api/v1/events \
  -H "Authorization: Bearer rra_live_…" \
  -H "Content-Type: application/json" \
  -d '{"customerName":"Ann Lee","phone":"+12125550142","smsConsent":true,"externalId":"INV-1042"}'
```

Fields: `customerName` (required), `phone` and/or `email`, `smsConsent`, `completedAt` (ISO 8601, default now), `externalId` (recommended; makes retries safe), `staffName`, `serviceType`.
Batch: `{ "events": [ … ] }` with up to 100 events. Works with a Zapier / Make / n8n "Webhook / HTTP request" step.

## Scripts

`npm test` (unit tests for the intake pipeline) · `npm run typecheck` · `npm run lint` · `npm run build`
