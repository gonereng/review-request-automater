import Link from "next/link";
import { Icon, type IconName } from "./icon";

/** Full class strings per tone, so Tailwind can see them. */
const tones = {
  primary: { card: "bg-primary/10 border-primary/25", solid: "bg-primary", text: "text-primary", badge: "bg-primary-subtle text-primary border-primary" },
  success: { card: "bg-success/10 border-success/25", solid: "bg-success", text: "text-success", badge: "bg-success-subtle text-success border-success" },
  info: { card: "bg-info/10 border-info/25", solid: "bg-info", text: "text-info", badge: "bg-info-subtle text-info border-info" },
  warning: { card: "bg-warning/10 border-warning/25", solid: "bg-warning", text: "text-warning", badge: "bg-warning-subtle text-warning border-warning" },
  danger: { card: "bg-danger/10 border-danger/25", solid: "bg-danger", text: "text-danger", badge: "bg-danger-subtle text-danger border-danger" },
  neutral: { card: "bg-neutral-100 border-line", solid: "bg-neutral-500", text: "text-neutral-500", badge: "bg-neutral-100 text-neutral-600 border-neutral-400" },
};
export type Tone = keyof typeof tones;

/** Tinted headline tile: icon square, label, big number, change line. */
export function StatCard({ tone, icon, label, value, note }: { tone: Tone; icon: IconName; label: string; value: string; note: string }) {
  const t = tones[tone];
  return (
    <div className={`flex gap-4 rounded-md border p-6 ${t.card}`}>
      <span className={`grid size-10 shrink-0 place-items-center rounded-md text-white ${t.solid}`}>
        <Icon name={icon} className="size-5" />
      </span>
      <div className="min-w-0">
        <h2 className="mb-4 leading-tight">{label}</h2>
        <div className="text-2xl leading-tight font-bold tabular-nums">{value}</div>
        <p className={`mt-0.5 text-xs ${t.text}`}>{note}</p>
      </div>
    </div>
  );
}

/** White tile with icon top-right and a footer line with a link. */
export function MetricCard({
  tone,
  icon,
  label,
  value,
  footer,
  href,
}: {
  tone: Tone;
  icon: IconName;
  label: string;
  value: string;
  footer: React.ReactNode;
  href?: string;
}) {
  return (
    <div className="rounded-md border border-line bg-surface px-6 py-6">
      <div className="flex items-start justify-between gap-4 pb-9">
        <div>
          <div className="mb-2 text-xl leading-tight font-bold tabular-nums">{value}</div>
          <div>{label}</div>
        </div>
        <span className={tones[tone].text}>
          <Icon name={icon} className="size-7" />
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 border-t border-line pt-5 text-xs text-neutral-600">
        <span>{footer}</span>
        {href && (
          <Link href={href} className="text-primary underline hover:text-primary-hover">
            View
          </Link>
        )}
      </div>
    </div>
  );
}

export function Panel({ title, action, children, className = "" }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`flex flex-col rounded-md border border-line bg-surface ${className}`}>
      <div className="flex min-h-[61px] items-center justify-between gap-4 border-b border-line px-6 py-3">
        <h2 className="text-[17.5px] leading-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Small outlined label used in panel headers (the template's "Today" / "Weekly" chip). */
export function Chip({ children }: { children: React.ReactNode }) {
  return <span className="rounded border border-neutral-500 px-2 py-1 text-xs whitespace-nowrap text-neutral-600">{children}</span>;
}

export function Badge({ tone, outline = false, children }: { tone: Tone; outline?: boolean; children: React.ReactNode }) {
  return (
    <span className={`inline-block rounded-md px-[7px] py-1 text-[10.5px] leading-none font-bold whitespace-nowrap ${tones[tone].badge} ${outline ? "border" : "border-0"}`}>
      {children}
    </span>
  );
}

/** Rounded-square placeholder in place of the template's product photos. */
export function Initials({ name }: { name: string }) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
  return (
    <span className="grid size-12 shrink-0 place-items-center rounded-md bg-neutral-100 text-sm font-medium text-neutral-600 uppercase" aria-hidden>
      {letters || "?"}
    </span>
  );
}

export function ListRow({ name, detail, end }: { name: string; detail: React.ReactNode; end: React.ReactNode }) {
  return (
    <li className="flex items-center gap-4 border-b border-line px-4 py-2 last:border-0">
      <Initials name={name} />
      <div className="min-w-0 flex-1">
        <p className="mb-1 truncate" title={name}>
          {name}
        </p>
        <p className="truncate text-xs text-neutral-600">{detail}</p>
      </div>
      <div className="shrink-0 text-right">{end}</div>
    </li>
  );
}
