import { unsubscribeByToken } from "@/lib/unsubscribe";

export const dynamic = "force-dynamic";
export const metadata = { title: "Unsubscribe", robots: { index: false } };

export default async function UnsubscribePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ done?: string }>;
}) {
  const { token } = await params;
  const { done } = await searchParams;

  async function confirm() {
    "use server";
    const { redirect } = await import("next/navigation");
    const ok = await unsubscribeByToken(token);
    redirect(`/u/${token}?done=${ok ? "1" : "0"}`);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 p-4 text-zinc-900">
      <div className="w-full max-w-sm space-y-4 rounded-lg border border-zinc-200 bg-surface p-6 text-center">
        {done === "1" ? (
          <p>You&apos;re unsubscribed. You won&apos;t get review requests from this business by email anymore.</p>
        ) : done === "0" ? (
          <p>This link is no longer valid.</p>
        ) : (
          <form action={confirm} className="space-y-4">
            <p>Stop receiving review request emails from this business?</p>
            <button className="w-full rounded-md bg-zinc-900 px-4 py-2 font-medium text-white hover:bg-zinc-700">Unsubscribe</button>
          </form>
        )}
      </div>
    </main>
  );
}
