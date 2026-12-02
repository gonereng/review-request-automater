# Review Requests for Zapier

A Zapier integration for **Review Requests**. Report a completed service from any Zap, and Review Requests automatically asks the customer for a Google review by SMS or email after your configured delay.

Typical Zaps: *job completed in Jobber / Housecall Pro → Review Requests*, *appointment finished in Calendly / Acuity → Review Requests*, *invoice paid in QuickBooks / Square → Review Requests*.

## What's included

- **Authentication** (API key): App URL and API key. Zapier checks the key against `GET /api/v1/me` and names the connection after the business.
- **Action: Report Completed Service** → `POST /api/v1/events`

| Field | Required | Notes |
|---|---|---|
| Customer Name | yes | |
| Mobile Phone | phone or email | Numbers without a country code use the country set in Review Requests |
| Email | phone or email | |
| SMS Consent | no (default: no) | Only customers who agreed to texts get an SMS; everyone else gets an email |
| Completed At | no | Defaults to now |
| External ID | no | Job or invoice number. Re-sending the same ID is safe (reported as a duplicate) |
| Service Type, Staff Name | no | Used for the per-service and per-staff statistics |

The output is the API's answer (`status`: `scheduled`, `skipped` with `reason`/`message`, or `duplicate`), so later Zap steps can use it.

Errors are explained to the user: an invalid customer shows the API's reason (e.g. *"phone: phone or email is required"*), and a rejected key asks the user to reconnect. Rate limits (`429`) are retried by Zapier after the API's `Retry-After`.

## Develop and test

```bash
npm install
npm test            # Zapier's app tester with mocked HTTP (nock)
npm run validate    # Zapier schema validation (offline)
```

## Publish

You need a Zapier account and the Zapier Platform CLI (installed as a dev dependency; the command is `zapier-platform`):

```bash
npx zapier-platform login
npx zapier-platform register "Review Requests"   # once: creates the integration and .zapierapprc
npx zapier-platform push                          # uploads this version (runs the online style check too)
```

The integration starts out **private**. Invite users from the Zapier developer dashboard (Manage → Sharing) to let your customers use it right away. A listing in Zapier's public app directory needs Zapier's review; check their current publishing requirements in the developer dashboard.

New versions: bump `version` in `package.json`, `push`, then promote or migrate users in the dashboard.
