/**
 * Review request templates for the public templates page. They use the same placeholders as the
 * app's message settings ({first_name}, {business}, {link}), so a template can be pasted into
 * Settings → Messages unchanged. Straight apostrophes only: a curly ’ turns an SMS into UCS-2,
 * which halves the characters per segment.
 */

export type TemplateChannel = "sms" | "email" | "in_person";

export interface ReviewTemplate {
  id: string;
  channel: TemplateChannel;
  title: string;
  /** When to use it. */
  when: string;
  subject?: string;
  body: string;
}

export const REVIEW_TEMPLATES: ReviewTemplate[] = [
  // ---- SMS ----
  {
    id: "sms-short",
    channel: "sms",
    title: "Short and simple",
    when: "Works for any business. The shortest version, so it stays within one text message.",
    body: "Hi {first_name}, thanks for choosing {business}! Would you leave us a Google review? {link}",
  },
  {
    id: "sms-30-seconds",
    channel: "sms",
    title: "It only takes a moment",
    when: "When customers think a review is a lot of work. Saying how quick it is lowers the barrier.",
    body: "Hi {first_name}, thanks for visiting {business} today. Do you have 30 seconds to share your experience on Google? {link}",
  },
  {
    id: "sms-home-service",
    channel: "sms",
    title: "After a home service visit",
    when: "Plumbers, HVAC, electricians, cleaners, landscapers: a few hours after the job is done.",
    body: "Hi {first_name}, thanks for trusting {business} with the job today. If you're happy with the work, a quick Google review would help us a lot: {link}",
  },
  {
    id: "sms-appointment",
    channel: "sms",
    title: "After an appointment",
    when: "Dentists, clinics, salons, spas. It doesn't mention the treatment, which keeps it private.",
    body: "Hi {first_name}, thank you for your visit at {business}. We'd love to hear how we did. Leave us a review here: {link}",
  },
  {
    id: "sms-restaurant",
    channel: "sms",
    title: "After a meal or visit",
    when: "Restaurants, cafes and shops, ideally the same evening or next morning.",
    body: "Hi {first_name}, thanks for coming to {business}! Enjoyed it? Tell others on Google: {link}",
  },
  {
    id: "sms-small-business",
    channel: "sms",
    title: "Small business, personal tone",
    when: "Owner-run businesses where customers know you personally.",
    body: "Hi {first_name}, it was great working with you! Reviews really help a small business like {business}. Would you leave us one? {link}",
  },
  {
    id: "sms-reminder",
    channel: "sms",
    title: "One gentle reminder",
    when: "Optional, at most once, 3 to 5 days after the first message. Never more than that.",
    body: "Hi {first_name}, just a quick reminder from {business}: if you have a moment, your Google review would mean a lot to us. {link}",
  },

  // ---- Email ----
  {
    id: "email-thanks",
    channel: "email",
    title: "Simple thank-you",
    when: "The default for any business. Friendly, short, one clear link.",
    subject: "How did we do, {first_name}?",
    body: [
      "Hi {first_name},",
      "",
      "Thanks for choosing {business}. If you have a minute, a quick Google review would mean a lot to us and helps others find us.",
      "",
      "{link}",
      "",
      "Thank you!",
      "{business}",
    ].join("\n"),
  },
  {
    id: "email-owner",
    channel: "email",
    title: "Personal note from the owner",
    when: "Small teams. A message that reads like it came from a person, not a system.",
    subject: "A quick favor, {first_name}?",
    body: [
      "Hi {first_name},",
      "",
      "Thank you for choosing {business}. As a small local business, we rely on word of mouth, and these days that means Google reviews.",
      "",
      "If you were happy with us, would you take a minute to share your experience? It helps neighbors find us and helps us keep improving.",
      "",
      "{link}",
      "",
      "Thanks so much,",
      "The team at {business}",
    ].join("\n"),
  },
  {
    id: "email-home-service",
    channel: "email",
    title: "After a home service job",
    when: "Contractors and home services, sent the day after the job.",
    subject: "Thanks for choosing {business}",
    body: [
      "Hi {first_name},",
      "",
      "Thanks again for having us out. We hope everything is working the way it should.",
      "",
      "If you're happy with the job, a short Google review would help other homeowners in the area decide who to call:",
      "",
      "{link}",
      "",
      "And if anything isn't right, just reply to this email and we'll make it right.",
      "",
      "{business}",
    ].join("\n"),
  },
  {
    id: "email-appointment",
    channel: "email",
    title: "After an appointment (clinics, dental, salons)",
    when: "Health and beauty. Keeps it general and never mentions the treatment.",
    subject: "Thank you for your visit, {first_name}",
    body: [
      "Hi {first_name},",
      "",
      "Thank you for visiting {business}. We hope you had a good experience with us.",
      "",
      "Would you share your feedback on Google? It only takes a minute and helps others find a practice they can trust.",
      "",
      "{link}",
      "",
      "We look forward to seeing you again.",
      "{business}",
    ].join("\n"),
  },
  {
    id: "email-reminder",
    channel: "email",
    title: "One gentle reminder",
    when: "Optional, once, about 5 days after the first email.",
    subject: "Still have a minute, {first_name}?",
    body: [
      "Hi {first_name},",
      "",
      "A few days ago we asked about your experience with {business}. If you haven't had a chance yet, we'd really appreciate a short Google review:",
      "",
      "{link}",
      "",
      "No worries if not, and thanks again for choosing us.",
      "{business}",
    ].join("\n"),
  },

  // ---- In person ----
  {
    id: "say-checkout",
    channel: "in_person",
    title: "At checkout or the end of the job",
    when: "Say it when the customer has just told you they're happy.",
    body: "I'm really glad you're happy with it! Would you mind leaving us a quick Google review? I'll send you the link by text so it only takes a second.",
  },
  {
    id: "say-sign",
    channel: "in_person",
    title: "Text for a counter sign or table card",
    when: "Next to a QR code at the register, on tables or in the waiting room.",
    body: "Enjoyed your visit? Scan to tell others on Google. It takes 30 seconds and means the world to us.",
  },
];

/** Fills placeholders for the preview. Empty values fall back to readable examples. */
export function previewTemplate(text: string, values: { first_name: string; business: string; link: string }) {
  const v = {
    first_name: values.first_name.trim() || "Sarah",
    business: values.business.trim() || "Joe's Plumbing",
    link: values.link.trim() || "https://g.page/r/CRk7xYz123AbEBM/review",
  };
  return text.replace(/\{(first_name|business|link)\}/g, (_, k: keyof typeof v) => v[k]);
}
