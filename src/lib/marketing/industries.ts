/**
 * Content for the industry landing pages (/for/<slug>). Templates use the app's placeholders, so they
 * can be pasted into Settings → Messages; a test checks them like the public templates.
 */

export interface Industry {
  slug: string;
  /** Plural noun used in titles: "HVAC companies". */
  name: string;
  /** Short label for cards and menus: "HVAC". */
  label: string;
  /** Who the customer is: "homeowner", "patient". */
  customer: string;
  headline: string;
  lead: string;
  /** Why reviews matter for this industry, 2–3 short paragraphs. */
  why: string[];
  /** When to send, specific to how the work happens. */
  timing: string;
  /** How completed jobs typically get into Review Requests. */
  intake: string;
  /** What to put in "service type" and "staff" for useful stats. */
  tracking: { services: string[]; staffLabel: string };
  /** Industry-specific advice. */
  tips: { title: string; text: string }[];
  sms: string;
  emailSubject: string;
  emailBody: string;
  faqs: { q: string; a: string }[];
}

const email = (...lines: string[]) => lines.join("\n");

export const INDUSTRIES: Industry[] = [
  {
    slug: "hvac",
    name: "HVAC companies",
    label: "HVAC",
    customer: "homeowner",
    headline: "Get more Google reviews for your HVAC business",
    lead: "Every install, tune-up and emergency repair is a chance for a review. Review Requests texts or emails each customer after the visit, so the good work your techs do shows up on Google.",
    why: [
      "When the AC fails in July, homeowners don't compare websites. They search, look at the map results, and call one of the first companies with lots of recent, good reviews.",
      "HVAC customers usually have a great experience: you fixed something urgent. But nobody thinks of leaving a review once the house is cool again. A short message the same day changes that.",
    ],
    timing:
      "Send a few hours after the tech leaves, once the customer has felt the system working. For installs, the next day works well. Review Requests waits 24 hours by default; you can shorten it.",
    intake:
      "Add jobs when they're closed: from your phone, by uploading a CSV export of completed jobs from your field-service software, or automatically through the webhook API or n8n.",
    tracking: { services: ["AC repair", "Furnace tune-up", "New install", "Emergency call"], staffLabel: "technician" },
    tips: [
      { title: "Let the tech mention it", text: "A quick “You'll get a text from us tomorrow, a review would really help” at the door makes the message expected, not random." },
      { title: "Seasonal peaks are review peaks", text: "Your busiest weeks bring the most jobs, so make sure requests go out automatically when nobody has time to think about them." },
      { title: "Track by technician", text: "Report the tech's name with each job. You'll see whose customers click most, which is great for coaching and friendly competition." },
    ],
    sms: "Hi {first_name}, thanks for choosing {business} today! If your system is running well, would you leave us a quick Google review? {link}",
    emailSubject: "How's your system running, {first_name}?",
    emailBody: email(
      "Hi {first_name},",
      "",
      "Thanks for choosing {business}. We hope everything is running smoothly and your home is comfortable again.",
      "",
      "If you're happy with our work, a short Google review helps other homeowners find a company they can trust:",
      "",
      "{link}",
      "",
      "If anything isn't right, just reply to this email and we'll take care of it.",
      "",
      "{business}",
    ),
    faqs: [
      {
        q: "Should I ask for a review after an emergency call?",
        a: "Yes. Emergency calls often produce the warmest reviews, because you solved an urgent problem. Wait a few hours so the customer has had time to calm down and see that everything works.",
      },
      {
        q: "What about maintenance plan visits?",
        a: "Ask after the first visit. Review Requests asks each customer at most once every 90 days by default, so regular maintenance customers aren't asked after every tune-up.",
      },
    ],
  },
  {
    slug: "plumbers",
    name: "plumbers",
    label: "Plumbers",
    customer: "customer",
    headline: "Get more Google reviews for your plumbing business",
    lead: "Leaks, clogs and water heaters: plumbing customers are relieved when you're done. Review Requests turns that relief into Google reviews with a text or email after every job.",
    why: [
      "People rarely know a plumber before they need one. They search on their phone, often in a hurry, and pick from the companies with the most and newest reviews in the map results.",
      "Most plumbing jobs end well, but customers forget about you the moment the water stops dripping. Asking the same day, with a one-tap link, gets you reviews you'd otherwise never see.",
    ],
    timing:
      "Send it the same evening or the next morning. For bigger jobs like a water heater or repipe, wait a day so the customer can see everything works.",
    intake:
      "Add jobs from your phone as you finish them, upload a CSV of completed jobs once a day, or connect your job management software through the webhook API or n8n.",
    tracking: { services: ["Drain cleaning", "Water heater", "Leak repair", "Repiping"], staffLabel: "plumber" },
    tips: [
      { title: "Mention it before you leave", text: "Tell the customer they'll get a short text asking how you did. Customers who expect the message respond more often." },
      { title: "Include photos of your work on Google", text: "Reviews plus before-and-after photos on your Business Profile make a strong case for calling you." },
      { title: "Don't chase", text: "One request per job is enough. Review Requests never asks the same customer again within 90 days, unless you change that." },
    ],
    sms: "Hi {first_name}, thanks for calling {business}! If you're happy with the job, would you leave us a quick Google review? {link}",
    emailSubject: "Thanks for choosing {business}, {first_name}",
    emailBody: email(
      "Hi {first_name},",
      "",
      "Thanks for trusting {business} with your plumbing. We hope everything is working perfectly.",
      "",
      "Would you take a minute to share your experience on Google? It helps your neighbors find a plumber they can rely on:",
      "",
      "{link}",
      "",
      "Thank you!",
      "{business}",
    ),
    faqs: [
      {
        q: "Can my plumbers add jobs from their phones?",
        a: "Yes. Adding a customer takes a name, a phone number or email, and optionally the plumber's name and the type of job. It works in any phone browser.",
      },
      {
        q: "What if a customer wasn't happy?",
        a: "Ask every customer the same way; screening out unhappy customers isn't allowed by Google. If a negative review comes in, reply politely and offer to fix the problem. Future customers notice how you respond.",
      },
    ],
  },
  {
    slug: "dentists",
    name: "dental practices",
    label: "Dentists",
    customer: "patient",
    headline: "Get more Google reviews for your dental practice",
    lead: "Patients choose a new dentist by reading reviews. Review Requests sends each patient a friendly message after their appointment, without mentioning anything about their treatment.",
    why: [
      "Choosing a dentist is personal, and new patients rely heavily on what other patients say. A practice with many recent reviews feels safer than one with a handful from years ago.",
      "Most patients are happy with their visit but would never think to post about it. A polite request the same day, with a direct link, is often all it takes.",
    ],
    timing:
      "Send it the same afternoon or the next morning. Skip requests after appointments that were uncomfortable or emotional, but don't filter by how happy you think the patient is.",
    intake:
      "Export the day's completed appointments from your practice management software as a CSV and upload it, or add patients by hand at checkout. Only send name, contact details and the visit date.",
    tracking: { services: ["Cleaning", "Checkup", "New patient visit"], staffLabel: "dentist or hygienist" },
    tips: [
      { title: "Never mention treatment", text: "Keep requests and your review replies general (“thank you for your visit”). Never confirm that someone is a patient or mention a procedure in a public reply." },
      { title: "Keep health data out", text: "Review Requests isn't built to store health information. Use general service types like “Checkup”, never diagnoses or treatment details." },
      { title: "Check your rules", text: "Professional and privacy rules for contacting patients differ by country and state. If you're unsure whether you may text patients for reviews, ask your compliance advisor first." },
    ],
    sms: "Hi {first_name}, thank you for your visit at {business}. We'd love to hear how we did. Would you leave us a Google review? {link}",
    emailSubject: "Thank you for your visit, {first_name}",
    emailBody: email(
      "Hi {first_name},",
      "",
      "Thank you for visiting {business}. We hope you had a comfortable visit with us.",
      "",
      "Would you share your experience on Google? It only takes a minute and helps others find a practice they can trust:",
      "",
      "{link}",
      "",
      "We look forward to seeing you again.",
      "{business}",
    ),
    faqs: [
      {
        q: "Is it OK to text patients asking for a review?",
        a: "Only if they agreed to receive texts from you, and as long as the message doesn't include health information. Patients without text consent get an email instead. Rules differ by country and state, so check with your compliance advisor if you're unsure.",
      },
      {
        q: "Should I reply to patient reviews?",
        a: "Yes, but keep replies general and never confirm details about a patient's care, even if they mentioned it themselves. A simple thank-you or an offer to talk by phone is safest.",
      },
    ],
  },
  {
    slug: "auto-repair",
    name: "auto repair shops",
    label: "Auto repair",
    customer: "customer",
    headline: "Get more Google reviews for your auto repair shop",
    lead: "Drivers pick a shop they can trust, and trust starts with reviews. Review Requests sends every customer a short message after they pick up their car.",
    why: [
      "Finding an honest mechanic is one of the main reasons people read reviews. Shops with many recent, detailed reviews get the call; shops without them get skipped.",
      "Happy customers drive off and forget. A message the day after pickup, when they've driven the car and everything feels right, is the best moment to ask.",
    ],
    timing: "Send it the day after pickup, so the customer has driven the car. Review Requests' default delay of 24 hours fits this well.",
    intake:
      "Upload a CSV of closed repair orders from your shop management software, add customers at the counter, or connect your system through the webhook API or n8n.",
    tracking: { services: ["Oil change", "Brakes", "Diagnostics", "Tires"], staffLabel: "service advisor or mechanic" },
    tips: [
      { title: "Ask at pickup, send the link later", text: "When the customer pays, mention they'll get a text. The message the next day then feels like a follow-up, not spam." },
      { title: "Quick jobs count too", text: "Oil changes and tire swaps bring many customers. Asking all of them, not just big repairs, builds review volume fast." },
      { title: "Reply to price complaints calmly", text: "Explain what was done and why, without arguing. Other drivers read your reply more closely than the review." },
    ],
    sms: "Hi {first_name}, thanks for bringing your car to {business}! How's it driving? A quick Google review would help us a lot: {link}",
    emailSubject: "How's your car running, {first_name}?",
    emailBody: email(
      "Hi {first_name},",
      "",
      "Thanks for trusting {business} with your car. We hope it's running great.",
      "",
      "If you were happy with the service, would you leave us a short Google review? It helps other drivers find a shop they can trust:",
      "",
      "{link}",
      "",
      "Drive safe,",
      "{business}",
    ),
    faqs: [
      {
        q: "Will regular customers get a message after every visit?",
        a: "No. Review Requests asks each customer at most once every 90 days by default, so customers who come in often aren't asked again and again. You can change the period in Settings.",
      },
      {
        q: "What if I only have a customer's email?",
        a: "Then they get an email. Text messages only go to customers with a mobile number who agreed to receive texts.",
      },
    ],
  },
  {
    slug: "salons",
    name: "hair and beauty salons",
    label: "Salons",
    customer: "client",
    headline: "Get more Google reviews for your salon",
    lead: "Clients love showing off a great cut or color. Review Requests sends them a friendly message after the appointment, so that feeling turns into a Google review.",
    why: [
      "New clients look at a salon's reviews and photos before they book. Recent reviews that mention stylists by name are especially convincing.",
      "Clients often say how happy they are in the chair, but that praise disappears once they leave. A message a few hours later, while they still love their look, captures it.",
    ],
    timing: "Send it the same evening, while the client is still enjoying their new look. Shorten the default 24-hour delay to a few hours in Settings.",
    intake:
      "Upload a CSV of the day's appointments from your booking software, add clients at checkout, or connect your booking system through the webhook API or n8n.",
    tracking: { services: ["Cut", "Color", "Highlights", "Nails"], staffLabel: "stylist" },
    tips: [
      { title: "Track by stylist", text: "Report each stylist's name. Clients often mention their stylist in reviews, and you'll see whose clients respond the most." },
      { title: "Ask regulars once in a while", text: "Loyal clients come every few weeks. Asking once every few months is plenty; Review Requests handles that with its cooldown." },
      { title: "Add a QR code at the desk", text: "A small sign at checkout with your review QR code reminds clients who prefer to review right away." },
    ],
    sms: "Hi {first_name}, thanks for visiting {business} today! Loving your new look? We'd be thrilled if you left us a Google review: {link}",
    emailSubject: "Loving your new look, {first_name}?",
    emailBody: email(
      "Hi {first_name},",
      "",
      "Thank you for visiting {business}. We hope you love your new look!",
      "",
      "If you enjoyed your appointment, a quick Google review would mean so much to our team:",
      "",
      "{link}",
      "",
      "See you next time,",
      "{business}",
    ),
    faqs: [
      {
        q: "Can I ask clients to mention their stylist?",
        a: "You can, gently, but don't tell them what to write. Many clients name their stylist on their own, especially when the request comes soon after the visit.",
      },
      {
        q: "Can I give a discount for a review?",
        a: "No. Google doesn't allow incentives for reviews of any kind. Ask every client the same way, without offering anything in return.",
      },
    ],
  },
  {
    slug: "cleaning-services",
    name: "cleaning services",
    label: "Cleaning services",
    customer: "customer",
    headline: "Get more Google reviews for your cleaning business",
    lead: "Customers come home to a spotless house and love it. Review Requests sends them a message right after, so that moment becomes a Google review.",
    why: [
      "Letting a cleaning company into your home takes trust, and reviews are how new customers decide who to trust.",
      "Customers usually aren't home during the cleaning, so there's no moment at the door to ask. An automatic text or email after each job fills that gap.",
    ],
    timing:
      "Send it the same evening, when the customer has come home to a clean house. For recurring cleanings, ask after the first visit and then only occasionally.",
    intake: "Upload a CSV of completed jobs from your scheduling software, add customers by hand, or connect your tools through the webhook API or n8n.",
    tracking: { services: ["Regular cleaning", "Deep cleaning", "Move-out cleaning"], staffLabel: "cleaner or team" },
    tips: [
      { title: "Recurring customers: once is enough", text: "Weekly or biweekly customers shouldn't get a request after every visit. Review Requests asks each customer at most once every 90 days by default." },
      { title: "Move-out cleanings are a great moment", text: "These customers are often stressed and very grateful. Ask the same day." },
      { title: "Name the team", text: "Report which team did the job. Reviews that mention cleaners by name build trust, and you'll see which teams get the most clicks." },
    ],
    sms: "Hi {first_name}, hope you're enjoying your clean home! Thanks for choosing {business}. Would you leave us a quick Google review? {link}",
    emailSubject: "Enjoying your clean home, {first_name}?",
    emailBody: email(
      "Hi {first_name},",
      "",
      "Thanks for choosing {business}. We hope you came home to a spotless, fresh space.",
      "",
      "If you're happy with our work, would you leave us a short Google review? It helps other families find a cleaning service they can trust:",
      "",
      "{link}",
      "",
      "Thank you!",
      "{business}",
    ),
    faqs: [
      {
        q: "My customers aren't home during the cleaning. When should the message go out?",
        a: "In the evening, when they're back home. Set your sending hours in Settings so messages never go out too early or too late.",
      },
      {
        q: "Can I send requests for a whole week at once?",
        a: "Yes. Upload a CSV with the completed jobs and their dates. Jobs older than 30 days are recorded but not asked about, so customers aren't contacted long after the visit.",
      },
    ],
  },
  {
    slug: "landscapers",
    name: "landscaping companies",
    label: "Landscapers",
    customer: "customer",
    headline: "Get more Google reviews for your landscaping business",
    lead: "A new patio or a fresh lawn is something customers are proud of. Review Requests asks them for a Google review once the job is finished, by text or email.",
    why: [
      "Homeowners compare several landscapers before hiring one, and reviews with photos of finished projects are what makes them call.",
      "Your best work is visible from the street, but it doesn't help you online unless customers write about it. A short message after the project is done makes that easy.",
    ],
    timing:
      "For projects, send it the day after completion. For regular maintenance, ask after the first few visits and then only occasionally.",
    intake: "Add customers when a project is signed off, upload a CSV of completed jobs, or connect your software through the webhook API or n8n.",
    tracking: { services: ["Lawn care", "Hardscaping", "Planting", "Cleanup"], staffLabel: "crew" },
    tips: [
      { title: "Invite photos", text: "Reviews with photos of the finished work are very persuasive. You can mention that photos are welcome, without making it a condition." },
      { title: "Seasonal businesses: keep asking", text: "Spring and fall bring the most jobs. Automatic requests make sure every one of them counts." },
      { title: "Ask the decision-maker", text: "Report the customer who hired you, not a tenant or neighbor, so the request reaches the person who knows the job." },
    ],
    sms: "Hi {first_name}, thanks for choosing {business}! We hope you love the result. Would you share it in a Google review? {link}",
    emailSubject: "How do you like it, {first_name}?",
    emailBody: email(
      "Hi {first_name},",
      "",
      "Thanks for choosing {business}. We hope you're enjoying your outdoor space.",
      "",
      "If you're happy with the result, would you leave us a Google review? Photos are welcome, and they help other homeowners picture what's possible:",
      "",
      "{link}",
      "",
      "Thank you!",
      "{business}",
    ),
    faqs: [
      {
        q: "We do weekly lawn care. Will customers get a text every week?",
        a: "No. Each customer is asked at most once every 90 days by default, so maintenance customers are only asked occasionally.",
      },
      {
        q: "Can crews add customers from the field?",
        a: "Yes. Adding a customer works in any phone browser and only takes a name and a phone number or email.",
      },
    ],
  },
];

export const industryBySlug = (slug: string) => INDUSTRIES.find((i) => i.slug === slug);
