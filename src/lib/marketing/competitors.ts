/**
 * Facts for the "<Competitor> alternative" pages. Every statement about a competitor must come from
 * their own public pricing page (see `source`), be dated (`checkedOn`), and be re-checked before it's
 * changed. Comparative advertising must be accurate and verifiable (EU Directive 2006/114/EC, § 6 UWG,
 * FTC Act): no guesses, no claims about things their page doesn't say. Notes from the last check
 * are in docs/competitor-facts.md.
 */

export interface Competitor {
  slug: string;
  name: string;
  /** Their pricing page, where every fact below can be checked. */
  source: string;
  checkedOn: string; // human-readable date
  checkedOnIso: string;
  /** One neutral sentence on what they are. */
  summary: string;
  /** What their pricing page says about price, as plain facts. */
  pricing: string;
  /** Lowest published monthly price in USD, or null if they don't publish one. */
  fromPrice: number | null;
  trial: string;
  contract: string;
  /** How you get started, per their pricing page. */
  gettingStarted: string;
  /** Review sites named on their page, or null if the page doesn't say. */
  reviewSites: string | null;
  /** Review-related features named on their page. */
  reviewFeatures: string[];
  /** Other product areas named on their page. */
  otherAreas: string[];
  /** Honest reasons someone should pick them instead. */
  chooseThemIf: string[];
}

export const COMPETITORS: Competitor[] = [
  {
    slug: "podium",
    name: "Podium",
    source: "https://www.podium.com/pricing",
    checkedOn: "December 3, 2026",
    checkedOnIso: "2026-12-03",
    summary: "Podium is an all-in-one lead conversion and communication platform for local businesses, with reviews as one of many tools.",
    pricing: "Core $399/month and Pro $599/month (USD); Signature has custom pricing. Podium's page says plans are designed with its sales team (“Talk to Sales”).",
    fromPrice: 399,
    trial: "No free trial is mentioned on the pricing page; it offers demos.",
    contract: "The pricing page doesn't state contract terms.",
    gettingStarted: "“Talk to Sales” or book a demo",
    reviewSites: "Google, Facebook and other review sites",
    reviewFeatures: [
      "Review requests by text",
      "Google, Facebook and industry-specific review sites",
      "Review management with AI responses",
      "Review reminder automation",
      "Reviews leaderboard",
    ],
    otherAreas: ["Shared inbox for texts, calls, email and social", "Phones", "Website chat", "Payments", "Text marketing", "AI employee", "Automations with 200+ integrations"],
    chooseThemIf: [
      "You want phones, payments, webchat and text marketing in one platform, not just reviews.",
      "You want reviews on Facebook and industry sites as well as Google.",
      "You want a dedicated customer success manager and personal onboarding.",
    ],
  },
  {
    slug: "birdeye",
    name: "Birdeye",
    source: "https://birdeye.com/pricing/",
    checkedOn: "December 3, 2026",
    checkedOnIso: "2026-12-03",
    summary: "Birdeye is a reputation and customer experience platform for multi-location businesses, covering reviews, listings, messaging and more.",
    pricing: "Plans (Starter, Growth, Dominate) are priced per location per month. Birdeye doesn't publish the prices: you enter a business email or schedule a call to get a quote.",
    fromPrice: null,
    trial: "No free trial is mentioned on the pricing page.",
    contract: "The pricing page doesn't state contract terms.",
    gettingStarted: "Enter a business email or schedule a call to get a quote",
    reviewSites: null,
    reviewFeatures: ["Reviews, included in every plan"],
    otherAreas: ["Search AI", "Listings", "Messaging", "Chatbot", "Social (Dominate plan)", "Add-ons: marketing automation, referrals, surveys, insights, competitors, ticketing, mass texting, payments"],
    chooseThemIf: [
      "You manage many locations and want listings, reviews and social media in one place.",
      "You need surveys, ticketing or competitor insights as well as reviews.",
      "You're fine with a sales process and per-location quotes.",
    ],
  },
  {
    slug: "nicejob",
    name: "NiceJob",
    source: "https://get.nicejob.com/pricing",
    checkedOn: "December 3, 2026",
    checkedOnIso: "2026-12-03",
    summary: "NiceJob is reputation marketing software for local service businesses: review requests plus widgets, social sharing, referrals and email marketing.",
    pricing: "Starter $95/month and Pro $135/month (USD), as published on NiceJob's pricing page.",
    fromPrice: 95,
    trial: "14-day free trial.",
    contract: "No contracts, according to NiceJob's pricing page.",
    gettingStarted: "Start a free trial online, or book a demo",
    reviewSites: null,
    reviewFeatures: [
      "SMS and email review requests with follow-ups",
      "Review widgets for your website",
      "Auto-posting reviews to social media",
      "Team leaderboard",
      "A reviews microsite",
      "AI review replies (Pro)",
    ],
    otherAreas: ["Repeat booking reminders (Pro)", "Referrals (Pro)", "Email broadcasts (Pro)", "NPS surveys (Pro)", "Competitive intel (Pro)", "Managed websites (sold separately)"],
    chooseThemIf: [
      "You want review widgets on your website and automatic posting to social media.",
      "You want referral and rebooking campaigns in the same tool.",
      "You'd like a public reviews page hosted for you.",
    ],
  },
];

export const competitorBySlug = (slug: string) => COMPETITORS.find((c) => c.slug === slug);
