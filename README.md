# Review Request Automator

After a service is completed, automatically send the customer an SMS or email with a direct link to the business's Google review page.

**Stack:** Next.js (App Router) · Appwrite (TablesDB) · Twilio (SMS) · Resend (email)

## Status

| Part | State |
|---|---|
| Intake: manual entry, CSV import, webhook API | ✅ built |
| Sender (scheduled Appwrite Function → Twilio / Resend) | ✅ built |
| Click tracking (`/r/…`) + email unsubscribe (`/u/…`) | ✅ built |
| Conversion dashboard (`/dashboard`) | ✅ built |
| Real review counts (Google Business Profile API) | ⏳ |
| Login: email + password, magic link, Google | ✅ built |
| Settings page (business, timing, channels, message texts) + API key revoking | ✅ built |
| Billing: free trial, Starter/Pro plans via Stripe, monthly limits | ✅ built |

## Docker

One image runs the web app, the sending worker and the Appwrite setup script.

```bash
cp .env.example .env              # fill in Appwrite, PUBLIC_APP_URL, Twilio/Resend, Stripe
docker compose run --rm setup     # once: create/migrate the Appwrite tables (safe to re-run)
docker compose up -d --build      # web app on http://localhost:3000 (APP_PORT) + worker
docker compose logs -f worker     # see requests going out
```

| Service | What it does |
|---|---|
| `app` | Next.js production server (standalone build, non-root user, health check on `/api/health`) |
| `worker` | Sends due review requests every `SEND_INTERVAL_SECONDS` (default 60) and cleans up expired rate-limit counters. Replaces the scheduled Appwrite Function when self-hosting. Running both is safe, because they share a lock. Stops cleanly on `docker compose stop`. |
| `setup` | One-off (`docker compose run --rm setup`): creates the database, tables and indexes |

Things to know:
- **Appwrite isn't included.** Use Appwrite Cloud or your own Appwrite installation, and make sure `APPWRITE_ENDPOINT` is reachable from inside the containers. If Appwrite runs on the same machine, `localhost` means the container itself: use the host's address or a shared Docker network.
- **The build needs internet access:** npm packages and the Poppins font from Google Fonts (`next/font`). Behind a proxy with its own CA: `docker build --secret id=ca_cert,src=ca.pem .`
- **Secrets stay out of the image.** `.env` is only read at runtime (`env_file`) and excluded by `.dockerignore`. Nothing is baked in at build time, so one image works for every environment.
- **`PUBLIC_APP_URL` must be the address customers can open.** Review links in SMS and email point there, so not `localhost` in production. Put a reverse proxy with HTTPS (Caddy, Traefik, nginx) in front of port 3000.
- Locally without Docker: `npm run worker` runs the same worker against `.env.local`.

## Landing page

`/` is the marketing page (`src/app/page.tsx`, components in `src/app/_landing/`). It's dark with the app's orange accent and Poppins font, and the pricing cards read from `src/lib/billing/plans.ts`, so they always match the real plans. The motion is CSS plus small client components, with no animation library:

- **Load:** the hero fades, un-blurs and rises in, staggered.
- **Scroll:** sections reveal on scroll (fade, blur and slide up), the quote un-blurs word by word as you scroll, and the chart bars grow and its line draws in when they come into view.
- **Always moving:** the business-type and feature strips scroll in a loop (paused on hover), light beams slowly pulse, and data flows along the "Connect your way" lines.
- **Mouse:** a glow follows the pointer on cards.

All motion turns off for visitors who prefer reduced motion, and the content stays visible without JavaScript.

## Light and dark mode

The app (dashboard, sign-in, onboarding) has a light and a dark theme. People switch with the sun/moon button in the top bar, or choose **Light / Dark / System** under Settings → Appearance. The choice is saved in the browser. *System* follows the device setting live, and other open tabs follow along.

How it works:
- **No flash:** a tiny inline script in `<head>` (`src/app/_theme/theme.ts`) sets `class="dark"` on `<html>` before the page paints.
- **Mirrored color scales:** in dark mode the Tailwind scales the app uses (neutral, zinc, red, amber, green, sky, …) are mirrored, 50↔950, 100↔900 and so on. Existing classes like `text-neutral-600` or `bg-amber-50 text-amber-800` get the right dark counterpart without per-component `dark:` classes. The mirrored values are generated from Tailwind's palette into `src/app/theme-dark-palette.css` (`npm run gen:dark-palette`).
- **Surfaces:** cards and panels use the `surface` color (`bg-surface`), so `text-white` on orange buttons stays white. Custom tokens (`line`, `*-subtle`, chart colors) get dark values in `globals.css`.
- **Exceptions:** the landing page is always dark and keeps the original scales (`.lp-root`). The email preview stays light, because it shows the real email.

## Legal pages

`/privacy` (Privacy Policy, GDPR plus US state privacy notes), `/terms` (Terms of Use: B2B only, German law, including the data processing terms for customers' contacts) and `/imprint` (Impressum, required for German websites). They're linked from the landing page, sign-up, login and dashboard footers.

The operator's details live in `src/lib/legal/operator.ts`: company, address, contact, register, VAT ID, supervisory authority, hosting provider and Appwrite region. Values still in `[BRACKETS]` are highlighted on the pages. `npm run legal:check` lists them and fails until all are filled in, so run it before launch.

The texts are a carefully written starting point, not legal advice. Have them reviewed by a lawyer before launch, especially the data processing terms, which customers may ask to receive as a separate signed document.

## SEO and the free review link tool

Keyword and competitor research is in [docs/seo-research.md](docs/seo-research.md).

- **Technical SEO**: titles, descriptions and canonical URLs per page; Open Graph/Twitter previews with generated share images (`opengraph-image.tsx`); `/sitemap.xml` and `/robots.txt` (`src/app/sitemap.ts`, `robots.ts`); JSON-LD for the product, FAQs and breadcrumbs (`src/lib/seo/site.tsx`). Private pages (dashboard, login, onboarding) are `noindex`. All absolute URLs come from `PUBLIC_APP_URL`; with Docker it's also passed as a build argument, because docs and legal pages are pre-rendered at build time.
- **Free Google review link & QR code generator** at `/tools/google-review-link`: turns a Place ID or a `g.page/r/…` link into the review link, with a QR code (PNG/SVG, generated in the browser) and a ready-to-send text. Its CTA hands the link to onboarding, so new sign-ups don't have to look it up again.
- **Search by business name** (optional): set `GOOGLE_PLACES_API_KEY` to a Google Cloud key restricted to *Places API (New)*. Each search is one Text Search call, billed by Google; `/api/tools/places` limits searches to 10 per 10 minutes and 40 per day per IP, and `GOOGLE_PLACES_DAILY_LIMIT` (default 500) per day overall. Without a key the tab is hidden and the tool works with Place IDs and links.
- **Guide** at `/guides/get-more-google-reviews` and **templates** at `/templates/review-request` (shared building blocks in `src/app/_landing/article.tsx`, page frame in `marketing-shell.tsx`). The templates live in `src/lib/marketing/review-templates.ts` and use the app's placeholders; a test makes sure each one passes the Settings validation and stays within 2 text messages. When you change a page's content, update its `UPDATED` date.
- **Industry pages** at `/for` and `/for/<industry>` (HVAC, plumbers, dentists, auto repair, salons, cleaning services, landscapers). Content lives in `src/lib/marketing/industries.ts`; add an entry there and the page, sitemap entry and share image follow. The same test checks their templates.
- **Comparison pages** at `/alternatives` and `/alternatives/<competitor>` (Podium, Birdeye, NiceJob). Comparative advertising must be accurate and verifiable, so every fact about a competitor comes from their own public pricing page, with a source link and check date (`src/lib/marketing/competitors.ts`; verbatim quotes in `docs/competitor-facts.md`). **Re-check these pages regularly**: a test fails once the oldest check is more than 6 months old, as a reminder.
- After deploying, add the site to [Google Search Console](https://search.google.com/search-console) and submit `https://YOUR-DOMAIN/sitemap.xml`.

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

**Removing a request:** on the Requests page, any request that hasn't gone out yet (scheduled, skipped, failed or cancelled) can be removed. Sent requests, and requests the sender is handing to Twilio or Resend at that moment, can't be removed. If a request is removed after the sender picked it up but before it was sent, the sender's claim step finds it gone and skips it. Removing also frees its `externalId`, so the same job can be added again.

## How sending works

The `send-due` Appwrite Function runs every 5 minutes (`src/lib/sender/run.ts`):

1. Takes a lock (a row in `locks`) so two runs can never overlap.
2. Marks requests stuck in `sending` for 15+ min as `failed`. They are **not** retried, because the customer may already have the message.
3. For each `pending` request with `sendAt <= now`:
   - outside the sending window (late run) → moved to the next morning
   - re-picks the channel with current settings and opt-outs (e.g. falls back to email if the number replied STOP)
   - marks it `sending`, sends, then `sent` (with provider message ID), or `failed` / retry
4. Retries temporary errors (network, 429, 5xx, bad credentials) after 5 min, 30 min, 2 h and 6 h, up to 5 attempts. Permanent errors (invalid number, opted out, invalid email) fail right away.

Messages contain a tracked link, `PUBLIC_APP_URL/r/<token>`. It records the first click (ignoring link-preview bots) and redirects to the business's Google review URL. Emails carry a one-click `List-Unsubscribe` header and an unsubscribe link. SMS opt-outs (STOP) are picked up from Twilio's error 21610. Opted-out addresses are skipped both at intake and at send time.

Without Twilio or Resend credentials, that channel counts as disabled. Set `SENDER_MODE=log` to print messages instead of sending them.

### Deploying the function

```bash
npm run build:functions                 # bundles functions/send-due/dist/main.js
# set projectId in appwrite.json, then with the Appwrite CLI:
appwrite push functions
```

Then add the sender variables from `.env.example` (`PUBLIC_APP_URL`, Twilio, Resend) to the function's environment variables in the Appwrite console. The function uses Appwrite's built-in per-execution API key (scopes `rows.read`, `rows.write`). To test locally instead: `SENDER_MODE=log npm run send:due`.

## Conversion dashboard

`/dashboard` shows, for the last 7 / 30 / 90 days (in the business's time zone):

- **Click-through to Google** (clicked ÷ sent), with the change vs the previous period
- Customers added, requests sent, review page visits, median time from send to click
- Sent vs clicked per day (weekly for 90 days), with hover tooltips and a data table
- Click rate by staff member, service, channel (SMS/email) and source (manual/CSV/webhook)
- Why customers weren't asked (scheduled, failed, skip reasons)

Numbers follow customers *added* in the period (a cohort). Appwrite has no GROUP BY, so `src/lib/stats/load.ts` pages through the rows with only the needed columns, and `computeStats()` aggregates them (capped at 50,000 rows per view). "Clicked" means the review page was opened. Google doesn't say who posted a review, so counting actual reviews needs the Google Business Profile API.

The request list moved to `/dashboard/requests`.

## Review widget

Businesses can show their Google rating and reviews on their own website: **Dashboard → Review widget** (`/dashboard/widget`) picks the Google listing (search, Place ID or a review link containing one), turns the widget on and gives an embed snippet:

```html
<div data-review-widget="WIDGET_KEY" data-layout="cards" data-theme="light"></div>
<script src="https://YOUR-APP/widget.js" defer></script>
```

Layouts: `cards`, `list`, `badge`. Themes: `light`, `dark`, `auto`. `data-lang` sets the language of Google's text. The script (`public/widget.js`, no build step) renders into a shadow root, so the host site's CSS can't break it, and loads only when the widget scrolls into view.

**How it gets reviews today: Google Places API (New).** `GET /api/widget/<key>` calls Place Details with the field mask `rating,userRatingCount,googleMapsUri,reviews` (`src/lib/reviews/google-places.ts`). Google's rules shape the design:

- **No storing or caching** of ratings or reviews (Maps Platform Terms 3.2.3(b); only Place IDs may be stored). So every widget view is a fresh, billed call ("Place Details Enterprise + Atmosphere", $25 per 1,000 after 1,000 free per month, as of December 2026), and the API responds with `Cache-Control: no-store`.
- **At most 5 reviews**, chosen and ordered by Google by relevance. The widget shows them unfiltered and says so (Google requires a notice on ordering).
- **Attribution:** the official Google Maps logo (`public/widget/`, unmodified), each author's name, photo and profile link, a link to each review on Google Maps, "Report review" links, a "Translated by Google" note, and the visit date for places in France.

Cost controls, all of which fall back to **link mode** (just the "Review us on Google" button, no Google call) instead of an error:

| Limit | Where |
|---|---|
| Monthly views per plan: trial 100, Starter 300, Pro 800 | `widgetViews` in `src/lib/billing/plans.ts` |
| 60 loads per visitor IP per 10 minutes | `src/app/api/widget/[key]/route.ts` |
| Global daily ceiling, default 2000 | `GOOGLE_PLACES_WIDGET_DAILY_LIMIT` |
| Crawlers (Googlebot renders JavaScript), inactive plans, Google errors | link mode |

The dashboard shows the month's views. "Get a new embed code" rotates the public widget key.

**Later: Google Business Profile API.** `ReviewSource` in `src/lib/reviews/types.ts` is the seam. A Business Profile source (OAuth by the business owner) can return all reviews in the same `WidgetFeed` shape, so the embed script and dashboard stay as they are. Check the Business Profile API's own policies on storing reviews when access is approved; the no-caching rule above is specific to the Places API.

After pulling this change, run the setup again (`npm run setup:appwrite`, or `docker compose run --rm setup` with Docker/Coolify): it adds the `googlePlaceId`, `widgetEnabled` and `widgetKey` columns and the `by_widget_key` index. Set `GOOGLE_PLACES_API_KEY` (and optionally `GOOGLE_PLACES_WIDGET_DAILY_LIMIT`) in your deployment's environment; without the key the widget shows link mode only.

## Setup

```bash
npm install
cp .env.example .env.local   # fill in Appwrite endpoint, project ID and API key
npm run setup:appwrite       # creates DB, tables and indexes (safe to re-run)
npm run dev                  # http://localhost:3000 → sign up → onboarding creates your business
```

### Appwrite console settings for login

1. **Auth → Settings:** enable *Email/Password* and *Magic URL*.
2. **Overview → Platforms:** add a *Web* platform with your app's hostname (`localhost` for dev). Appwrite only redirects magic links and Google sign-in to registered hostnames.
3. **Auth → Settings → Google:** enable it and paste a Client ID and Secret from Google Cloud Console (APIs & Services → Credentials → OAuth client ID, type "Web application"). Add the redirect URI that Appwrite shows there to the Google client's *Authorized redirect URIs*.
4. **API key scopes:** besides the database scopes, add `sessions.write`, `users.read` and `users.write`.

**Google sign-in fails with "Invalid redirect"?** Appwrite refused to start the sign-in, almost always because the hostname of `PUBLIC_APP_URL` isn't registered as a Web platform (Overview → Platforms). It has to match exactly: `localhost` is not `127.0.0.1`, and a deployed domain or IP needs its own platform. The server log line "Google sign-in could not start" shows Appwrite's actual message and the fix. Users see a friendly error on the login page.

### Custom domain for Google sign-in

By default, Google's sign-in screen says "to continue to **appwrite.io**". The sign-in runs through Appwrite, so Google redirects back to Appwrite's address, and Google names that address. Google won't show your app's name instead, because you can't prove that you own `appwrite.io`. To make the screen say "Review Requests", move Appwrite onto a subdomain of your own:

1. **Custom domain in Appwrite:** in your project, open **Settings → Custom domains** and add e.g. `auth.yourdomain.com`. Create the CNAME record Appwrite shows at your DNS provider, then wait until the domain is verified and has an SSL certificate. Custom domains may depend on your Appwrite plan.
2. **Point the app at it:** set `APPWRITE_ENDPOINT=https://auth.yourdomain.com/v1` in `.env` and in your hosting environment, then restart. No code changes are needed. The `send-due` Appwrite Function gets its endpoint from Appwrite automatically. If you use the Docker `worker` instead, it reads the same `.env`.
3. **New redirect URI in Google:** open **Auth → Settings → Google** in Appwrite. It now shows a redirect URI on your domain (`https://auth.yourdomain.com/v1/account/sessions/oauth2/callback/google/<project-id>`). Add it in Google Cloud under **Credentials → your OAuth client → Authorized redirect URIs**. Keep the old `appwrite.io` URI until you've tested the new one, then remove it.
4. **Branding in Google Cloud** (**Google Auth Platform → Branding**, formerly "OAuth consent screen"):
   - App name **Review Requests**, logo and support email
   - Application home page: `https://yourdomain.com`
   - Privacy policy: `https://yourdomain.com/privacy`
   - Terms of service: `https://yourdomain.com/terms`
   - Authorized domain: `yourdomain.com`. Prove you own it in Google Search Console if Google asks.
5. **Publish and verify:** under **Audience**, set the publishing status to **In production** (in "Testing" only listed test users can sign in). Then submit the branding for verification. The app only uses the basic scopes (name and email), so this is usually a short review without a security assessment. Until it's approved, Google shows your domain instead of the app name.
6. **Test:** sign out, then use **Continue with Google**. The screen should say "to continue to Review Requests" (or your domain while verification is pending). If it fails with "Invalid redirect", check that the app's hostname is still registered under **Overview → Platforms** (see above).

## How login works

All three methods end in an Appwrite session whose secret is kept in an httpOnly cookie (`rra_session`). The browser never talks to Appwrite directly.

- **Email + password:** server actions call `account.create` / `createEmailPasswordSession` with the server API key.
- **Magic link:** `createMagicURLToken` (creates the account on first use). Appwrite emails a link to `/auth/callback?userId=…&secret=…`, which exchanges it for a session. Also serves as "forgot password".
- **Google:** `createOAuth2Token` → Google → Appwrite → the same `/auth/callback`.

After sign-in, users without a business go to `/onboarding` (name, Google review link, country, time zone). Each user owns one business. Every dashboard page and action loads the business via the session (`getCurrentBusiness()`), so users only ever see their own data. The webhook API still authenticates with API keys.

### Rate limits

Appwrite doesn't rate-limit requests made with an API key, so the app limits them itself (`src/lib/auth/rate-limit.ts`):

| What | Limit |
|---|---|
| Sign-in | 8 per email and 30 per IP per 15 min |
| Sign-up | 10 per IP per hour |
| Magic links | 3 per email and 10 per IP per 15 min |
| Test sends | 5 per hour and 20 per day per business |
| Webhook API | 120 requests per minute per business (a batch of up to 100 events counts once) → `429` with `Retry-After` |

The counters live in the Appwrite table `rate_limits`, so every server instance shares them. Each check is one atomic `incrementRowColumn`, so concurrent requests on different servers can't both slip under the limit. Rows are keyed by a hash, so no emails or IPs are stored. The `send-due` function deletes expired counters. If the table can't be reached, requests are allowed and the error is logged (fail open). Set `RATE_LIMIT_STORE=memory` to keep counts in the process instead (tests, single-process dev).

## Settings

`/dashboard/settings` has three sections, each saved on its own:

- **Business:** name, Google review link, country (default for phone numbers), time zone
- **When to ask:** delay after service, sending hours, how often the same customer may be asked, SMS/email on or off. At least one channel must stay on. A new delay applies to customers added afterwards; new sending hours also apply to requests already scheduled.
- **Messages:** SMS text, email subject and email text with `{first_name}`, `{business}` and `{link}`. There's a live preview, and an SMS segment counter because carriers bill per segment. "Reply STOP to opt out." is added to texts that don't mention STOP. In emails, a `{link}` on its own line becomes a "Leave a review" button, and an unsubscribe link is always added. Texts equal to the default are stored empty, so improvements to the defaults reach everyone who didn't customize them.

**Send a test** (under Messages) sends the texts currently in the editor, saved or not, to the owner's email or a mobile number, through the real Twilio/Resend setup. The customer name is the owner's own name. The link (`/r/test_<businessId>`) opens the Google review page without being tracked, and nothing is stored or counted in stats. Common setup errors (Twilio trial accounts and unverified numbers, missing geo permissions, unregistered 10DLC, bad credentials, unverified Resend domain) are explained in plain language. Limited to 5 tests per hour and 20 per day per business.

Webhook API keys can be listed and revoked on `/dashboard/api`.

**Danger zone → Delete account** (end of Settings): the owner confirms by typing the business name. Deletion runs in an order that fails safe (`src/lib/account/delete.ts`):
1. The Stripe subscription is cancelled immediately. If that fails, nothing is deleted.
2. All review requests, API keys and opt-outs of the business are deleted. Scheduled requests are then never sent.
3. The business is deleted, then the login (the Appwrite user, which ends all sessions).

Every step can be repeated, so retrying after a partial failure finishes the job. Invoices stay in Stripe for the legal retention period.

## Billing

| | Free trial | Starter | Pro |
|---|---|---|---|
| Price | free, no card | $19/mo | $39/mo |
| Review requests sent | 50 total | 150 / month | 600 / month |
| Length | 14 days | monthly | monthly |

Plans and limits are configured in `src/lib/billing/plans.ts`, and prices in Stripe.

- **Buying:** "Choose plan" opens Stripe Checkout. Existing subscribers are sent to the Stripe Customer Portal instead, for switching plans, updating cards, cancelling and invoices, so nobody ends up with two subscriptions.
- **Sync:** `/api/stripe/webhook` verifies Stripe's signature and, for checkout and subscription events, re-reads the subscription from Stripe and stores plan, status, period end and cancellation on the business. Duplicate or out-of-order events are harmless.
- **Limits:** the sender checks `getEntitlement()` before each send. Requests over the limit, or for businesses whose trial or subscription ended, are marked *skipped* with a reason rather than sent late. Monthly usage counts requests sent since the 1st in the business's time zone. Failed payments (`past_due`) keep sending while Stripe retries.
- **Banner:** the dashboard shows one when the trial is ending, 80% of the limit is used, a payment failed, or sending is paused.
- **Trial bar:** during the free trial, the dashboard overview shows the end date ("Free trial until …"), the days left and the trial requests used, with a link to choose a plan. It turns amber in the last 3 days or past 80% of the requests. The trial starts when onboarding is finished.

### Stripe setup

1. Create a product with two monthly prices and put their IDs in `STRIPE_PRICE_STARTER` and `STRIPE_PRICE_PRO`.
2. Add a webhook endpoint `https://<app>/api/stripe/webhook` with the events `checkout.session.completed` and `customer.subscription.created/updated/deleted/paused/resumed`, and put its signing secret in `STRIPE_WEBHOOK_SECRET`. Locally: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.
3. In the Customer Portal settings, allow switching between the two prices, cancelling, and updating payment methods.
4. Re-run `npm run setup:appwrite` (adds billing columns).

Set `BILLING_MODE=off` (in the app and the `send-due` function) to turn limits off for development.

## Data isolation between businesses

Browsers never talk to Appwrite: the tables are created with no permissions, so a user who copies their session cookie still can't read any rows. All data access happens on the server with the Appwrite API key, which bypasses permissions. Keeping businesses apart is therefore enforced in code, in one place:

- **`BusinessScope`** (`src/lib/appwrite/scope.ts`) is locked to one business ID. Every list adds `businessId = …`, every create stamps it, and get/update of a single row first checks that the row belongs to the business. The business row itself can only be read or updated for that ID, and its owner can't be changed.
- **Dashboard code** gets its scope only from `getCurrentBusiness()`, which takes the business from the signed-in session, never from the request.
- **Cross-business lookups** (business by login, API key, review-link token or Stripe customer) live in `src/lib/appwrite/system.ts`, used only where that's the point.
- **`data-access.test.ts`** enforces this. It fails if code outside the data layer queries tables directly, if an unlisted file uses `system.ts` or constructs a `BusinessScope`, or if dashboard code imports the raw database client.

Database-level isolation (Appwrite Teams with row security, and dashboard reads running with the user's session) is the next step, best done together with staff accounts.

## Docs

Public integration docs at `/docs` (`src/app/docs`), in the app's light/dark style:
- **Overview** (`/docs`): how integrations work, API keys, the Webhook API (fields, responses, limits) and what happens after sending. The skip reasons come from the app's own code, so they stay in sync.
- **n8n** (`/docs/integrations/n8n`): install, connect, field mapping, an importable example workflow, results and troubleshooting. The example lives in `src/lib/docs/n8n-example-workflow.json` and is served both on the page (with a copy button) and as a download. It was tested in n8n 2.50: published, called via its webhook, and checked against the requests that arrived.

Add a guide by creating a page under `src/app/docs/integrations/` and an entry in `src/app/docs/_components/nav.ts`.

## n8n community node

`integrations/n8n-nodes-review-requests` is an n8n community node ("Review Requests" → *Report completed service*) that calls the webhook API. It has its own README, dependencies and build (`npm install && npm run build` inside that folder). It's built with n8n's official `@n8n/node-cli`, passes its strict community-node lint, and was tested end to end in n8n 2.50. `GET /api/v1/me` exists so the node's credential can check an API key.

## Zapier integration

`integrations/zapier-review-requests` is a Zapier Platform integration with the *Report Completed Service* action and API-key authentication, built with `zapier-platform-core` 19. It has its own README, dependencies and tests (`npm install && npm test && npm run validate` inside that folder). Publishing needs a Zapier account: `zapier-platform register`, then `push`. It starts as a private integration that you share via invite link.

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
