/**
 * Long-running sender for Docker / self-hosting — an alternative to the scheduled Appwrite
 * Function. Every SEND_INTERVAL_SECONDS (default 60) it sends due review requests and cleans
 * up expired rate-limit counters. Running it next to the Appwrite Function is safe: both take
 * the same lock, so a request is never sent twice.
 */
import { purgeExpiredRateLimits } from "../src/lib/appwrite/rate-limit-store";
import { AppwriteSenderStore } from "../src/lib/appwrite/sender-store";
import { adminTables } from "../src/lib/appwrite/server";
import { sendersFromEnv } from "../src/lib/sender/from-env";
import { sendDueRequests } from "../src/lib/sender/run";

const intervalMs = Math.max(15, Number(process.env.SEND_INTERVAL_SECONDS) || 60) * 1000;
const log = (msg: string) => console.log(`${new Date().toISOString()} ${msg}`);

let stopping = false;
let wake: (() => void) | null = null;
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => {
    log(`${signal} received, finishing the current run and exiting`);
    stopping = true;
    wake?.();
  });
}

async function runOnce() {
  const db = adminTables();
  const { sms, email, config, billingMode } = sendersFromEnv(process.env, log);
  const summary = await sendDueRequests({ store: new AppwriteSenderStore(db), sms, email, config, billingMode, log });
  const busy = summary.sent + summary.retrying + summary.failed + summary.skipped + summary.deferred + summary.recoveredStuck > 0;
  if (busy || summary.locked) log(JSON.stringify(summary));
  const purged = await purgeExpiredRateLimits(db);
  if (purged) log(`Purged ${purged} expired rate-limit counters`);
}

async function main() {
  // Fail fast on missing configuration instead of logging the same error every minute.
  sendersFromEnv(process.env, log);
  adminTables();
  log(`Worker started, checking every ${intervalMs / 1000}s`);
  while (!stopping) {
    try {
      await runOnce();
    } catch (err) {
      // Keep running: Appwrite or a provider may just be briefly unavailable.
      log(`Run failed: ${err instanceof Error ? (err.stack ?? err.message) : String(err)}`);
    }
    if (stopping) break;
    await new Promise<void>((resolve) => {
      wake = resolve;
      setTimeout(resolve, intervalMs);
    });
  }
  log("Worker stopped");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
