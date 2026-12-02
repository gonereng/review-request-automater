import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/app/dashboard/_components/icon";

export function H2({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="group scroll-mt-24 pt-10 text-2xl font-semibold tracking-tight text-neutral-900">
      <a href={`#${id}`} className="no-underline">
        {children}
        <span className="ml-2 text-neutral-300 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden>
          #
        </span>
      </a>
    </h2>
  );
}

export function H3({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h3 id={id} className="scroll-mt-24 pt-4 text-lg font-semibold text-neutral-900">
      {children}
    </h3>
  );
}

export function P({ children }: { children: ReactNode }) {
  return <p className="leading-relaxed text-neutral-700">{children}</p>;
}

export function Code({ children }: { children: ReactNode }) {
  return <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[0.85em] text-neutral-900">{children}</code>;
}

const calloutTones = {
  info: { box: "border-info/40 bg-info-subtle/50", icon: "alert" as IconName, iconClass: "text-info" },
  warning: { box: "border-warning/50 bg-warning-subtle/60", icon: "alert" as IconName, iconClass: "text-amber-600" },
  tip: { box: "border-success/40 bg-success-subtle/50", icon: "zap" as IconName, iconClass: "text-success" },
};

export function Callout({ tone = "info", title, children }: { tone?: keyof typeof calloutTones; title?: string; children: ReactNode }) {
  const t = calloutTones[tone];
  return (
    <div className={`flex gap-3 rounded-lg border px-4 py-3 text-sm ${t.box}`}>
      <Icon name={t.icon} className={`mt-0.5 size-4 shrink-0 ${t.iconClass}`} />
      <div className="space-y-1 text-neutral-800">
        {title && <div className="font-semibold">{title}</div>}
        <div className="leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

/** Numbered steps with a connecting line. */
export function Steps({ children }: { children: ReactNode }) {
  return <ol className="relative space-y-8 border-l border-line pl-8 [counter-reset:step]">{children}</ol>;
}

export function Step({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <li id={id} className="relative scroll-mt-24 [counter-increment:step]">
      <span
        className="absolute top-0 -left-[45px] grid size-7 place-items-center rounded-full border border-primary/40 bg-primary-subtle text-xs font-semibold text-primary before:content-[counter(step)]"
        aria-hidden
      />
      <h3 className="text-lg font-semibold text-neutral-900">{title}</h3>
      <div className="mt-2 space-y-3">{children}</div>
    </li>
  );
}

export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line">
      <table className="w-full text-left text-sm">
        <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-4 py-2.5 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r, i) => (
            <tr key={i} className="align-top">
              {r.map((c, j) => (
                <td key={j} className="px-4 py-2.5 text-neutral-700">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CardLink({ href, icon, title, text, note }: { href?: string; icon: IconName; title: string; text: string; note?: string }) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-3">
        <span className="grid size-10 place-items-center rounded-lg bg-primary-subtle text-primary">
          <Icon name={icon} className="size-5" />
        </span>
        {note && <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs text-neutral-600">{note}</span>}
      </div>
      <div className="mt-4 font-semibold text-neutral-900">{title}</div>
      <p className="mt-1 text-sm text-neutral-600">{text}</p>
    </>
  );
  return href ? (
    <Link href={href} className="block rounded-lg border border-line bg-surface p-5 transition-colors hover:border-primary/50">
      {body}
    </Link>
  ) : (
    <div className="rounded-lg border border-dashed border-line bg-surface p-5 opacity-80">{body}</div>
  );
}
