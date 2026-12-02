# n8n-nodes-review-requests

An [n8n](https://n8n.io/) community node for **Review Requests**. Report a completed service from any n8n workflow, and Review Requests automatically asks the customer for a Google review by SMS or email after your configured delay.

Typical workflows: *job marked done in your field-service tool → Review Requests*, *appointment completed in your booking system → Review Requests*, *new paid invoice → Review Requests*.

## Installation

In n8n, open **Settings → Community Nodes → Install**, enter `n8n-nodes-review-requests` and confirm. See n8n's [community nodes installation guide](https://docs.n8n.io/integrations/community-nodes/installation/).

## Credentials

Create a **Review Requests API** credential:

| Field | Value |
|---|---|
| App URL | The address of your Review Requests app, e.g. `https://app.example.com` |
| API Key | In Review Requests, open **Webhook API → API keys → Create key**. Keys start with `rra_live_`. |

Saving the credential checks the key against `GET /api/v1/me`.

## Operations

**Completed Service → Report** sends one request per input item to `POST /api/v1/events`.

| Field | Required | Notes |
|---|---|---|
| Customer Name | yes | |
| Mobile Phone | phone or email | Numbers without a country code use the country set in Review Requests |
| Email | phone or email | |
| SMS Consent | no | Only customers who agreed to texts get an SMS; everyone else gets an email |
| Completed At | no | Defaults to now. Times without a time zone use the business time zone |
| External ID | no | Your job or invoice number. Re-sending the same ID is safe: it's reported as a duplicate |
| Service Type, Staff Name | no | Used for the per-service and per-staff statistics |

### Output

The response from Review Requests, for example:

```json
{ "status": "scheduled", "id": "6b1024a8000041f73be3", "channel": "sms", "sendAt": "2026-12-03T14:00:00.000Z" }
```

`status` is `scheduled`, `skipped` (with a `reason`, e.g. the customer was asked recently or opted out) or `duplicate`.

Invalid customers (for example neither phone nor email) and a wrong API key become errors that explain the problem. Turn on the node's **On Error → Continue** setting to keep processing the remaining items.

The node can also be used as a tool by n8n AI agents.

## Compatibility

Built with `@n8n/node-cli` 1.4 and tested with n8n 2.50.

## Development

```bash
npm install
npm run dev      # starts n8n with this node and rebuilds on changes
npm run lint     # n8n community-node rules (strict)
npm run build
```

Before publishing, replace the placeholder author email in `package.json`, then run `npm run release`.

## License

MIT
