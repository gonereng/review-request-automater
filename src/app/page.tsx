import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Icon, type IconName } from "@/app/dashboard/_components/icon";
import { getCurrentUser } from "@/lib/auth/session";
import { PLANS, PLAN_IDS, TRIAL } from "@/lib/billing/plans";
import { Faq } from "./_landing/faq";
import { Logo } from "./_landing/logo";
import { ChartMock, ChipsMock, DashboardMock, HubDiagram, MessagesMock, TimelineMock } from "./_landing/mockups";
import { Reveal, SpotlightCard, WordReveal } from "./_landing/motion";
import { Nav } from "./_landing/nav";
import "./_landing/landing.css";

export const metadata: Metadata = {
  title: "Review Requests — more Google reviews on autopilot",
  description:
    "Automatically text or email every customer 24 hours after the job with a one-tap link to your Google review page. Built for restaurants, dentists and contractors. From $19/month.",
};

const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

/* ---------- Building blocks ---------- */

function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border border-primary/50 bg-primary/10 px-4 py-1.5 text-xs font-medium tracking-wider text-primary uppercase shadow-[0_0_24px_-8px_rgb(230_98_57/0.8)]">
      {children}
    </span>
  );
}

function SectionHeader({ badge, title, text }: { badge: string; title: string; text: string }) {
  return (
    <Reveal className="mx-auto mb-14 max-w-2xl text-center">
      <Badge>{badge}</Badge>
      <h2 className="mt-5 text-3xl font-semibold tracking-tight text-white sm:text-[42px] sm:leading-[1.15]">{title}</h2>
      <p className="mt-4 text-base text-neutral-400">{text}</p>
    </Reveal>
  );
}

/** Soft vertical light beams behind a section. */
function Beams() {
  const beams = [
    { left: "18%", w: "8%", delay: 0 },
    { left: "34%", w: "5%", delay: 1.5 },
    { left: "48%", w: "10%", delay: 0.7 },
    { left: "64%", w: "6%", delay: 2.2 },
    { left: "78%", w: "9%", delay: 1.1 },
  ];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
      <div className="absolute top-0 left-1/2 h-64 w-[70%] -translate-x-1/2 rounded-full bg-primary/15 blur-[100px]" />
      {beams.map((b) => (
        <span
          key={b.left}
          className="lp-beam absolute top-0 h-full bg-gradient-to-b from-primary/25 via-primary/5 to-transparent blur-2xl"
          style={{ left: b.left, width: b.w, "--d": `${b.delay}s` } as CSSProperties}
        />
      ))}
    </div>
  );
}

function Marquee({ items, reverse = false, duration = 40 }: { items: { icon?: IconName; label: string }[]; reverse?: boolean; duration?: number }) {
  const row = (hidden: boolean) =>
    items.map((it, i) => (
      <span
        key={`${hidden}-${i}`}
        aria-hidden={hidden || undefined}
        className="mx-2 flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-5 py-2.5 text-sm whitespace-nowrap text-neutral-300"
      >
        {it.icon && <Icon name={it.icon} className="size-4 text-primary" />}
        {it.label}
      </span>
    ));
  return (
    <div className="lp-marquee" data-reverse={reverse || undefined} style={{ "--dur": `${duration}s` } as CSSProperties}>
      <div className="lp-marquee-track">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

/** Card surface. `highlight` swaps the hairline for an orange border and glow (one border color, so nothing competes). */
const card = (highlight = false) =>
  `rounded-2xl border bg-gradient-to-b from-white/[0.06] to-white/[0.015] shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] ${
    highlight ? "border-primary/50 shadow-[0_0_80px_-24px_rgb(230_98_57/0.7)]" : "border-white/10"
  }`;

function PrimaryButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="lp-glow inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:bg-primary-hover"
    >
      {children}
    </Link>
  );
}

function SecondaryButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:border-white/30 hover:bg-white/[0.08]"
    >
      {children}
    </a>
  );
}

/* ---------- Content ---------- */

const industries = ["Restaurants", "Dentists", "Plumbers", "HVAC", "Hair salons", "Auto repair", "Cleaning services", "Clinics", "Contractors", "Landscapers", "Spas", "Vets"];

const featurePills: { icon: IconName; label: string }[] = [
  { icon: "clock", label: "Smart send window" },
  { icon: "shield", label: "Duplicate protection" },
  { icon: "message", label: "SMS + email" },
  { icon: "ban", label: "Opt-out handling" },
  { icon: "upload", label: "CSV import" },
  { icon: "code", label: "Webhook API" },
  { icon: "pointer", label: "Click tracking" },
  { icon: "send", label: "Test sends" },
];

const reasons: { icon: IconName; title: string; text: string }[] = [
  { icon: "zap", title: "Set it and forget it", text: "Add a customer once. The follow-up happens on its own, every single time." },
  { icon: "upload", title: "Works with what you use", text: "Type it in on your phone, upload a CSV from your POS, or connect Zapier, Make or n8n." },
  { icon: "shield", title: "Duplicate-proof", text: "The same job reported twice still sends just one request. No awkward double asks." },
  { icon: "ban", title: "Respects opt-outs", text: "STOP replies and unsubscribes are honored automatically, on every channel." },
  { icon: "send", title: "Test before you send", text: "Write your own wording, preview it live and send yourself a test in one click." },
  { icon: "percent", title: "Priced for local business", text: `From $${PLANS.starter.priceMonthly}/month, instead of $249+ for an all-in-one suite.` },
];

const hubNodes: { icon: IconName; title: string; text: string }[] = [
  { icon: "plus", title: "Manual entry", text: "Add a customer from your phone in seconds when the job is done." },
  { icon: "upload", title: "CSV import", text: "Export from your POS or booking tool and upload. Columns are detected for you." },
  { icon: "pointer", title: "Zapier, Make & n8n", text: "Trigger a request the moment a job is marked complete." },
  { icon: "code", title: "Webhook API", text: "Send finished jobs straight from your own software." },
];

const comparison = {
  us: ["From $19/month, cancel anytime", "Set up in about 5 minutes", "Focused on getting you reviews", "Click-through by staff and service", "Free 14-day trial, no card"],
  them: ["$249+/month for the full suite", "Lengthy onboarding and setup", "Dozens of features you won't use", "Results buried in big reports", "Often sold on long contracts"],
};

const faqs = [
  {
    q: "How does it know when a job is done?",
    a: "You add the customer when the job is finished: by hand, by uploading a CSV, or automatically through Zapier, Make, n8n or our webhook API. The request goes out 24 hours later (you can change the delay).",
  },
  {
    q: "Will it annoy my customers?",
    a: "No. Each customer is asked at most once every 90 days (adjustable), messages only go out during your sending hours, and anyone who replies STOP or unsubscribes is never contacted again.",
  },
  {
    q: "Do I need permission to text customers?",
    a: "Yes. Text messages only go to customers who agreed to receive texts. Everyone else automatically gets an email instead.",
  },
  {
    q: "Can I change what the message says?",
    a: "Yes. Edit the SMS and email text with your customer's first name and your business name, see a live preview, and send yourself a test before it goes out.",
  },
  {
    q: "How do you measure results?",
    a: "We count clicks on the review link, per staff member, service and channel. Google doesn't tell anyone who actually posted a review, so clicks are the most honest measure available.",
  },
  {
    q: "What happens after the free trial?",
    a: `Pick Starter or Pro to keep sending. If you don't, sending pauses and your data stays put. The trial includes ${TRIAL.requests} review requests over ${TRIAL.days} days, no credit card needed.`,
  },
];

/* ---------- Page ---------- */

/** Signed in? Visitors without a session cookie skip the Appwrite check entirely; if Appwrite is
 *  unreachable we show the logged-out page rather than an error. */
async function isSignedIn(): Promise<boolean> {
  try {
    return !!(await getCurrentUser());
  } catch {
    return false;
  }
}

export default async function LandingPage() {
  const signedIn = await isSignedIn();
  const cta = signedIn ? { href: "/dashboard", label: "Go to dashboard" } : { href: "/signup", label: "Start free trial" };

  return (
    <div className="lp-root min-h-screen overflow-x-clip bg-[#0a0908] text-neutral-200 [color-scheme:dark] selection:bg-primary/40">
      {/* Without JavaScript, show everything instead of waiting for scroll reveals. */}
      <noscript>
        <style>{`.lp-reveal{opacity:1!important;transform:none!important;filter:none!important}.lp-grow{transform:none!important}.lp-draw{stroke-dashoffset:0!important}`}</style>
      </noscript>
      <Nav signedIn={signedIn} />

      <main>
        {/* Hero */}
        <section className="relative pt-36 pb-16 sm:pt-44">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            <div className="absolute inset-0 [background-image:linear-gradient(rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.05)_1px,transparent_1px)] [background-size:72px_72px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,#000_30%,transparent_75%)]" />
            <div className="lp-beam absolute -top-40 left-1/2 h-[520px] w-[900px] max-w-full -translate-x-1/2 rounded-full bg-primary/25 blur-[120px]" />
            <div className="lp-beam absolute top-0 left-[8%] h-[700px] w-40 rotate-[24deg] bg-gradient-to-b from-primary/30 to-transparent blur-3xl" style={{ "--d": "1.2s" } as CSSProperties} />
            <div className="lp-beam absolute top-0 right-[8%] h-[700px] w-40 -rotate-[24deg] bg-gradient-to-b from-primary/25 to-transparent blur-3xl" style={{ "--d": "2.4s" } as CSSProperties} />
          </div>

          <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6">
            <div className="lp-rise inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pr-4 pl-2 text-sm text-neutral-300" style={d(0)}>
              <span className="flex gap-0.5 rounded-full bg-primary/15 px-2 py-1 text-warning">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Icon key={i} name="star" className="size-3 fill-current" />
                ))}
              </span>
              More 5-star reviews, zero follow-up
            </div>
            <h1 className="lp-rise mt-7 bg-gradient-to-b from-white to-neutral-400 bg-clip-text text-[40px] leading-[1.08] font-semibold tracking-tight text-transparent sm:text-6xl md:text-7xl" style={d(120)}>
              Turn every happy customer into a Google review
            </h1>
            <p className="lp-rise mx-auto mt-6 max-w-2xl text-base text-neutral-400 sm:text-lg" style={d(240)}>
              We text or email your customers 24 hours after every job with a one-tap link to your Google review page, then show you who clicked.
            </p>
            <div className="lp-rise mt-9 flex flex-wrap justify-center gap-3" style={d(360)}>
              <PrimaryButton href={cta.href}>
                {cta.label} <Icon name="arrowRight" />
              </PrimaryButton>
              <SecondaryButton href="#how-it-works">See how it works</SecondaryButton>
            </div>
            {!signedIn && (
              <p className="lp-rise mt-5 text-xs text-neutral-500" style={d(480)}>
                {TRIAL.days}-day free trial · No credit card · Set up in 5 minutes
              </p>
            )}
          </div>

          <div className="lp-rise relative mt-16" style={d(600)}>
            <p className="mb-5 text-center text-xs tracking-wider text-neutral-500 uppercase">Built for local businesses</p>
            <Marquee items={industries.map((label) => ({ label }))} duration={45} />
          </div>
        </section>

        {/* Features bento */}
        <section id="features" className="relative scroll-mt-20 py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeader badge="Features" title="Everything it takes to ask. Nothing extra." text="One job, done well: getting the review request to the right customer, at the right moment, in the right way." />
            <div className="grid gap-5 lg:grid-cols-5">
              <Reveal className="lg:col-span-2">
                <SpotlightCard className={`${card()} h-full p-7`}>
                  <h3 className="text-xl text-white">Perfect timing</h3>
                  <p className="mt-2 mb-7 text-sm text-neutral-400">Requests go out 24 hours after the job, and only between 9:00 and 20:00 your time.</p>
                  <TimelineMock />
                </SpotlightCard>
              </Reveal>
              <Reveal className="lg:col-span-3" delay={120}>
                <SpotlightCard className={`${card()} h-full p-7`}>
                  <h3 className="text-xl text-white">Messages people actually open</h3>
                  <p className="mt-2 mb-7 text-sm text-neutral-400">A text when customers agreed to SMS, an email otherwise. Always in your own words.</p>
                  <MessagesMock />
                </SpotlightCard>
              </Reveal>
              <Reveal className="lg:col-span-3">
                <SpotlightCard className={`${card()} h-full p-7`}>
                  <h3 className="text-xl text-white">See what converts</h3>
                  <p className="mt-2 mb-7 text-sm text-neutral-400">Click-through by day, staff member, service and channel, compared with the period before.</p>
                  <ChartMock />
                </SpotlightCard>
              </Reveal>
              <Reveal className="lg:col-span-2" delay={120}>
                <SpotlightCard className={`${card()} h-full p-7`}>
                  <h3 className="text-xl text-white">Polite by default</h3>
                  <p className="mt-2 mb-7 text-sm text-neutral-400">Regulars aren&apos;t asked again for 90 days, and every opt-out is respected.</p>
                  <ChipsMock />
                </SpotlightCard>
              </Reveal>
            </div>
          </div>
        </section>

        {/* Why */}
        <section className="relative py-24">
          <Beams />
          <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeader badge="Why Review Requests" title="Built for busy local businesses" text="No marketing team needed. If you can add a contact to your phone, you can run this." />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {reasons.map((r, i) => (
                <Reveal key={r.title} delay={(i % 3) * 110}>
                  <SpotlightCard className={`${card()} h-full bg-[#0f0d0c]/80 p-7 backdrop-blur`}>
                    <span className="grid size-12 place-items-center rounded-xl border border-primary/40 bg-primary/10 text-primary shadow-[0_0_30px_-8px_rgb(230_98_57/0.8)]">
                      <Icon name={r.icon} className="size-5" />
                    </span>
                    <h3 className="mt-6 text-lg text-white">{r.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-neutral-400">{r.text}</p>
                  </SpotlightCard>
                </Reveal>
              ))}
            </div>
            <Reveal className="mt-14">
              <Marquee items={featurePills} reverse duration={38} />
            </Reveal>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="relative scroll-mt-20 py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeader badge="How it works" title="Connect your way" text="Customers come in from wherever you already work. Review requests go out on their own." />
            <Reveal>
              <HubDiagram nodes={hubNodes} />
            </Reveal>
          </div>
        </section>

        {/* Comparison */}
        <section className="relative py-24">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <SectionHeader badge="Comparison" title="Why it beats an all-in-one suite" text="You want more reviews, not another platform to learn." />
            <div className="grid gap-5 md:grid-cols-2">
              {(
                [
                  ["Review Requests", comparison.us, true],
                  ["All-in-one suites", comparison.them, false],
                ] as const
              ).map(([title, rows, ours], col) => (
                <Reveal key={title} delay={col * 140}>
                  <div className={`${card(ours)} h-full p-2`}>
                    <div className="flex items-center justify-center gap-2 py-4 text-lg text-white">
                      {ours && (
                        <span className="grid size-7 place-items-center rounded-md bg-primary text-white">
                          <Icon name="star" className="size-4" />
                        </span>
                      )}
                      {title}
                    </div>
                    <ul>
                      {rows.map((row) => (
                        <li key={row} className="flex items-center gap-3 border-t border-white/[0.07] px-5 py-4 text-sm">
                          <Icon name={ours ? "check" : "close"} className={`size-4 shrink-0 ${ours ? "text-primary" : "text-neutral-500"}`} />
                          <span className={ours ? "text-neutral-200" : "text-neutral-400"}>{row}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Quote */}
        <section className="relative py-28">
          <div className="pointer-events-none absolute inset-x-0 top-1/2 h-72 -translate-y-1/2 bg-primary/[0.07] blur-[100px]" aria-hidden />
          <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6">
            <Reveal>
              <Badge>Why we built this</Badge>
            </Reveal>
            <WordReveal
              className="mt-8 text-2xl leading-snug font-medium text-white sm:text-[34px]"
              text="“Most happy customers would gladly leave a review. They just never get asked at the right moment. So we made asking automatic.”"
              highlight="So we made asking automatic.”"
            />
            <Reveal className="mt-8 flex items-center justify-center gap-3 text-sm text-neutral-400">
              <span className="grid size-8 place-items-center rounded-full bg-primary/15 text-primary">
                <Icon name="star" className="size-4" />
              </span>
              The Review Requests team
            </Reveal>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="relative scroll-mt-20 py-24">
          <Beams />
          <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeader badge="Pricing" title="Simple plans that pay for themselves" text="Start free. Upgrade when the reviews start coming in. Cancel anytime." />
            <div className="grid gap-5 lg:grid-cols-3">
              {[
                {
                  name: "Free trial",
                  price: "$0",
                  per: `for ${TRIAL.days} days`,
                  features: [`${TRIAL.requests} review requests`, "SMS and email", "All intake options", "No credit card needed"],
                  cta: signedIn ? "Go to dashboard" : "Start free trial",
                  href: signedIn ? "/dashboard" : "/signup",
                  popular: false,
                },
                ...PLAN_IDS.map((id) => ({
                  name: PLANS[id].name,
                  price: `$${PLANS[id].priceMonthly}`,
                  per: "/ month",
                  features: PLANS[id].features,
                  cta: `Choose ${PLANS[id].name}`,
                  // Signed-in owners pick or change plans on the billing page.
                  href: signedIn ? "/dashboard/billing" : "/signup",
                  popular: id === "pro",
                })),
              ].map((plan, i) => (
                <Reveal key={plan.name} delay={i * 120}>
                  <SpotlightCard
                    className={`${card(plan.popular)} flex h-full flex-col bg-[#0f0d0c]/85 p-7 backdrop-blur`}
                  >
                    <div className="flex items-center gap-2 text-white">
                      {plan.name}
                      {plan.popular && <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-medium text-white">Popular</span>}
                    </div>
                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="text-5xl font-semibold tracking-tight text-white">{plan.price}</span>
                      <span className="text-sm text-neutral-400">{plan.per}</span>
                    </div>
                    <Link
                      href={plan.href}
                      className={`mt-7 rounded-xl px-4 py-3 text-center text-sm font-medium transition ${
                        plan.popular ? "lp-glow bg-primary text-white hover:bg-primary-hover" : "border border-white/15 bg-white/[0.05] text-white hover:bg-white/[0.1]"
                      }`}
                    >
                      {plan.cta}
                    </Link>
                    <div className="mt-7 mb-3 text-sm text-neutral-400">Includes:</div>
                    <ul className="space-y-3 text-sm">
                      {plan.features.map((f) => (
                        <li key={f} className="flex gap-3 text-neutral-200">
                          <Icon name="check" className="mt-0.5 size-4 shrink-0 text-primary" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </SpotlightCard>
                </Reveal>
              ))}
            </div>
            <Reveal className="mt-8 text-center">
              <span className="inline-block rounded-full border border-white/10 bg-white/[0.04] px-5 py-2.5 text-sm text-neutral-400">
                Prices in USD. Pay monthly, cancel anytime from your dashboard.
              </span>
            </Reveal>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="relative scroll-mt-20 py-24">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <SectionHeader badge="FAQ" title="Questions, answered" text="Everything you need to know before your first review request goes out." />
            <Reveal>
              <Faq items={faqs} />
            </Reveal>
          </div>
        </section>

        {/* Final CTA */}
        <section className="relative overflow-hidden pt-24">
          <Beams />
          <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6">
            <Reveal>
              <Badge>Ready when you are</Badge>
              <h2 className="mt-5 text-3xl font-semibold tracking-tight text-white sm:text-5xl">Start collecting reviews this week</h2>
              <p className="mx-auto mt-4 max-w-xl text-neutral-400">
                Set up in minutes, send your first request today, and watch the stars add up.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <PrimaryButton href={cta.href}>
                  {cta.label} <Icon name="arrowRight" />
                </PrimaryButton>
                <SecondaryButton href="#pricing">View pricing</SecondaryButton>
              </div>
            </Reveal>
          </div>
          {/* A window onto the tilted dashboard that fades out at the bottom */}
          <Reveal className="relative mt-14 h-[300px] overflow-hidden px-4 sm:h-[440px]">
            <div className="pt-6">
              <DashboardMock />
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-[#0a0908] via-[#0a0908]/70 to-transparent" aria-hidden />
          </Reveal>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative border-t border-white/10 bg-[#0a0908]">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-12 sm:px-6 md:flex-row md:items-center md:justify-between">
          <Logo />
          <nav className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-neutral-400" aria-label="Footer">
            <a href="#features" className="hover:text-white">Features</a>
            <a href="#pricing" className="hover:text-white">Pricing</a>
            <a href="#faq" className="hover:text-white">FAQ</a>
            <Link href="/docs" className="hover:text-white">Docs</Link>
            {signedIn ? (
              <Link href="/dashboard" className="hover:text-white">Dashboard</Link>
            ) : (
              <>
                <Link href="/login" className="hover:text-white">Log in</Link>
                <Link href="/signup" className="hover:text-white">Sign up</Link>
              </>
            )}
          </nav>
        </div>
        <div className="mx-auto max-w-6xl border-t border-white/[0.06] px-4 py-6 text-xs text-neutral-500 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>© {new Date().getFullYear()} Review Request Automator</span>
            <span className="flex gap-5">
              <Link href="/privacy" className="hover:text-white">Privacy Policy</Link>
              <Link href="/terms" className="hover:text-white">Terms of Use</Link>
              <Link href="/imprint" className="hover:text-white">Imprint</Link>
            </span>
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-primary/10 to-transparent" aria-hidden />
      </footer>
    </div>
  );
}
