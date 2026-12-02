/** Sidebar of the docs. Items without href are shown as "coming soon". */
export const docsNav: { title: string; items: { label: string; href?: string; note?: string }[] }[] = [
  {
    title: "Getting started",
    items: [
      { label: "Overview", href: "/docs" },
      { label: "API keys", href: "/docs#api-keys" },
      { label: "Webhook API", href: "/docs#webhook-api" },
      { label: "What happens after you send", href: "/docs#after-sending" },
    ],
  },
  {
    title: "Integrations",
    items: [
      { label: "n8n", href: "/docs/integrations/n8n" },
      { label: "Zapier", note: "Coming soon" },
      { label: "Make", note: "Coming soon" },
    ],
  },
];
