import { createHash } from "node:crypto";

export const API_KEY_PREFIX = "rra_live_";
export const hashApiKey = (key: string) => createHash("sha256").update(key).digest("hex");
