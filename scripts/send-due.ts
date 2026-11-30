/**
 * Runs one sender pass locally against your Appwrite project.
 *   npm run send:due                    → uses Twilio/Resend if configured
 *   SENDER_MODE=log npm run send:due    → prints messages instead of sending
 */
import { adminTables } from "../src/lib/appwrite/server";
import { AppwriteSenderStore } from "../src/lib/appwrite/sender-store";
import { sendersFromEnv } from "../src/lib/sender/from-env";
import { sendDueRequests } from "../src/lib/sender/run";

const { sms, email, config, billingMode } = sendersFromEnv(process.env);
sendDueRequests({ store: new AppwriteSenderStore(adminTables()), sms, email, config, billingMode, log: console.log })
  .then((summary) => console.log(summary))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
