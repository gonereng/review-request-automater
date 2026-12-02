/** Lists operator details that are still placeholders. Run before going live: npm run legal:check */
import { unfilledPlaceholders } from "../src/lib/legal/operator";

const missing = unfilledPlaceholders();
if (missing.length) {
  console.error(`Legal pages still have ${missing.length} placeholder(s). Fill them in src/lib/legal/operator.ts:\n`);
  for (const m of missing) console.error(`  • ${m}`);
  process.exit(1);
}
console.log("All operator details are filled in.");
