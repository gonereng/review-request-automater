"use client";

import { useEffect, useState } from "react";
import { CopyButton } from "@/app/_landing/copy-button";
import { previewTemplate, type ReviewTemplate, type TemplateChannel } from "@/lib/marketing/review-templates";
import { smsSegments } from "@/lib/sender/templates";
import { PREFILL_KEY } from "@/lib/tools/review-link";

const STOP = "Reply STOP to opt out.";

const SECTIONS: { channel: TemplateChannel; id: string; title: string; intro: string }[] = [
  {
    channel: "sms",
    id: "sms-templates",
    title: "Review request text message templates",
    intro:
      "Texts get read within minutes, which makes them the most effective way to ask. Keep them under 160 characters where you can: longer texts are split and billed as several messages. Only text customers who agreed to receive texts.",
  },
  {
    channel: "email",
    id: "email-templates",
    title: "Review request email templates",
    intro: "Email is the right choice when you don't have consent to text, and it leaves room for a more personal note. Use a short, human subject line and one clear link.",
  },
  {
    channel: "in_person",
    id: "in-person",
    title: "What to say in person",
    intro: "Asking face to face works best right after a customer says something nice. Follow up with the link, so they don't have to search for you.",
  },
];

const field =
  "w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white placeholder:text-neutral-500 outline-none transition focus:border-primary/60";

function TemplateCard({ t, values, raw }: { t: ReviewTemplate; values: { first_name: string; business: string; link: string }; raw: boolean }) {
  const show = (s: string) => (raw ? s : previewTemplate(s, values));
  const body = show(t.body);
  const subject = t.subject ? show(t.subject) : undefined;
  const seg = t.channel === "sms" ? smsSegments(`${previewTemplate(t.body, values)} ${STOP}`) : null;
  const copyText = subject ? `Subject: ${subject}\n\n${body}` : body;

  return (
    <article id={t.id} className="scroll-mt-24 rounded-xl border border-white/10 bg-white/[0.02] p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-white">{t.title}</h3>
          <p className="mt-1 text-sm text-neutral-400">{t.when}</p>
        </div>
        <div className="shrink-0">
          <CopyButton text={copyText} />
        </div>
      </div>
      <div className="mt-4 rounded-lg border border-white/[0.07] bg-[#0f0d0c] p-4 text-sm leading-relaxed text-neutral-200">
        {subject && (
          <p className="mb-3 border-b border-white/[0.07] pb-3">
            <span className="text-neutral-500">Subject: </span>
            {subject}
          </p>
        )}
        <p className="break-words whitespace-pre-wrap">{body}</p>
      </div>
      {seg && (
        <p className="mt-2 text-xs text-neutral-500">
          {seg.length} characters with &ldquo;{STOP}&rdquo; ·{" "}
          <span className={seg.segments > 1 ? "text-amber-300" : "text-emerald-300"}>
            {seg.segments === 1 ? "fits in 1 text message" : `${seg.segments} text messages`}
          </span>
          {seg.encoding === "UCS-2" && " · contains special characters, which shortens each message"}
        </p>
      )}
    </article>
  );
}

/** All templates, personalized live with the visitor's business name, a sample customer and their review link. */
export function TemplateGallery({ templates }: { templates: ReviewTemplate[] }) {
  const [values, setValues] = useState({ first_name: "", business: "", link: "" });
  const [raw, setRaw] = useState(false);

  // A link made with the free review link generator.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(PREFILL_KEY);
      if (saved?.startsWith("https://")) setValues((v) => (v.link ? v : { ...v, link: saved }));
    } catch {
      /* storage blocked */
    }
  }, []);

  const set = (k: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) => setValues((v) => ({ ...v, [k]: e.target.value }));

  return (
    <div className="space-y-16">
      <div className="rounded-2xl border border-white/10 bg-[#110f0e]/90 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-white">Personalize the templates</h2>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-neutral-300">
            <input type="checkbox" checked={raw} onChange={(e) => setRaw(e.target.checked)} className="size-4 accent-[#e66239]" />
            Show placeholders
          </label>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <label className="space-y-1">
            <span className="text-xs text-neutral-400">Your business name</span>
            <input value={values.business} onChange={set("business")} placeholder="Joe's Plumbing" maxLength={80} className={field} />
          </label>
          <label className="space-y-1">
            <span className="text-xs text-neutral-400">Customer&apos;s first name</span>
            <input value={values.first_name} onChange={set("first_name")} placeholder="Sarah" maxLength={40} className={field} />
          </label>
          <label className="space-y-1">
            <span className="text-xs text-neutral-400">Your Google review link</span>
            <input value={values.link} onChange={set("link")} placeholder="https://g.page/r/…/review" maxLength={300} className={field} />
          </label>
        </div>
        <p className="mt-3 text-xs text-neutral-500">
          {raw ? (
            <>
              Placeholders like <code className="text-neutral-300">{"{first_name}"}</code> work as-is in Review Requests, which fills them in for every customer.
            </>
          ) : (
            <>
              No review link yet?{" "}
              <a href="/tools/google-review-link" className="text-primary underline underline-offset-2">
                Create it for free
              </a>
              . Nothing you type here leaves your browser.
            </>
          )}
        </p>
      </div>

      {SECTIONS.map((s) => (
        <section key={s.id} id={s.id} className="scroll-mt-24">
          <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-[28px]">{s.title}</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-neutral-400">{s.intro}</p>
          <div className="mt-6 space-y-4">
            {templates
              .filter((t) => t.channel === s.channel)
              .map((t) => (
                <TemplateCard key={t.id} t={t} values={values} raw={raw} />
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}
