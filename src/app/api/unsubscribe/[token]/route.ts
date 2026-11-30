import { unsubscribeByToken } from "@/lib/unsubscribe";

/** RFC 8058 one-click unsubscribe: mail clients POST here from the List-Unsubscribe header. */
export async function POST(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const ok = await unsubscribeByToken(token);
  return new Response(null, { status: ok ? 200 : 404 });
}
