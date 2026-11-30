/**
 * Appwrite Function: runs every 5 minutes (see appwrite.json) and sends due review requests.
 * Bundled with esbuild (`npm run build:functions`) so it can share code with the Next.js app.
 */
import { createTables } from "@/lib/appwrite/server";
import { purgeExpiredRateLimits } from "@/lib/appwrite/rate-limit-store";
import { AppwriteSenderStore } from "@/lib/appwrite/sender-store";
import { sendersFromEnv } from "@/lib/sender/from-env";
import { sendDueRequests } from "@/lib/sender/run";

interface Context {
  req: { headers: Record<string, string> };
  res: { json: (body: unknown, status?: number) => unknown };
  log: (msg: unknown) => void;
  error: (msg: unknown) => void;
}

export default async function main({ req, res, log, error }: Context) {
  const env = process.env;
  // Appwrite injects a short-lived key scoped to the function's settings; fall back to a static key.
  const apiKey = req.headers["x-appwrite-key"] || env.APPWRITE_API_KEY;
  const endpoint = env.APPWRITE_FUNCTION_API_ENDPOINT || env.APPWRITE_ENDPOINT;
  const projectId = env.APPWRITE_FUNCTION_PROJECT_ID || env.APPWRITE_PROJECT_ID;
  if (!apiKey || !endpoint || !projectId) {
    error("Missing Appwrite endpoint, project ID or API key");
    return res.json({ ok: false, error: "misconfigured" }, 500);
  }

  try {
    const { sms, email, config, billingMode } = sendersFromEnv(env, log);
    const db = createTables({ endpoint, projectId, apiKey });
    const summary = await sendDueRequests({
      store: new AppwriteSenderStore(db),
      sms,
      email,
      config,
      billingMode,
      log,
    });
    log(JSON.stringify(summary));
    // Housekeeping: expired login/API rate-limit counters. Best effort.
    await purgeExpiredRateLimits(db).then(
      (n) => n && log(`Purged ${n} expired rate-limit counters`),
      (e) => error(`Rate-limit cleanup failed: ${e}`),
    );
    return res.json({ ok: true, summary });
  } catch (e) {
    error(e instanceof Error ? e.stack ?? e.message : String(e));
    return res.json({ ok: false, error: String(e) }, 500);
  }
}
