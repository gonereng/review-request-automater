import { build } from "esbuild";

// Bundles each function with its dependencies into a single file Appwrite can run without npm install.
await build({
  entryPoints: ["functions/send-due/src/main.ts"],
  outfile: "functions/send-due/dist/main.js",
  bundle: true,
  platform: "node",
  target: "node22",
  format: "esm",
  tsconfig: "tsconfig.json",
  // Some CommonJS deps call require(); give the ESM bundle one.
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
  logLevel: "info",
});
