import { configDefaults, defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  // integrations/* are separate packages with their own test runners (Jest for Zapier).
  test: { exclude: [...configDefaults.exclude, "integrations/**"] },
});
