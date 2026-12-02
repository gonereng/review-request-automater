import Link from "next/link";

export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-start justify-center bg-neutral-50 px-4 py-12 text-neutral-900 sm:items-center">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-1 text-center">
          <div className="text-sm font-semibold tracking-tight text-neutral-500">Review Requests</div>
          <h1 className="text-2xl">{title}</h1>
          {subtitle && <p className="text-sm text-neutral-600">{subtitle}</p>}
        </div>
        <div className="space-y-5 rounded-md border border-line bg-surface p-6">{children}</div>
        {footer && <p className="text-center text-sm text-neutral-600">{footer}</p>}
        <nav className="flex justify-center gap-4 text-xs text-neutral-500" aria-label="Legal">
          <Link href="/privacy" className="hover:text-neutral-800">Privacy</Link>
          <Link href="/terms" className="hover:text-neutral-800">Terms</Link>
          <Link href="/imprint" className="hover:text-neutral-800">Imprint</Link>
        </nav>
      </div>
    </main>
  );
}

export const inputClass =
  "w-full rounded-md border border-neutral-300 bg-surface px-3 py-2 text-base focus:border-primary focus:outline-none";
export const primaryButton =
  "w-full rounded-md bg-primary px-4 py-2.5 font-medium text-white hover:bg-primary-hover disabled:opacity-50";

export function Divider() {
  return (
    <div className="flex items-center gap-3 text-xs uppercase text-neutral-400">
      <span className="h-px flex-1 bg-neutral-200" />
      or
      <span className="h-px flex-1 bg-neutral-200" />
    </div>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
      {message}
    </p>
  );
}
