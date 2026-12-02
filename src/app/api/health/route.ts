/** Liveness check for Docker / load balancers. Doesn't touch Appwrite, so a database blip won't restart the app. */
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ ok: true });
}
