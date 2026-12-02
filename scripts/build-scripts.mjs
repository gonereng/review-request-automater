import { build } from "esbuild";

// Bundles the Node scripts the Docker image runs besides the web app (worker, Appwrite setup)
// into self-contained files, so the image doesn't need TypeScript tooling or full node_modules.
await build({
  entryPoints: { worker: "scripts/worker.ts", "setup-appwrite": "scripts/setup-appwrite.ts" },
  outdir: "dist-scripts",
  outExtension: { ".js": ".mjs" },
  bundle: true,
  platform: "node",
  target: "node22",
  format: "esm",
  tsconfig: "tsconfig.json",
  // Some CommonJS deps call require(); give the ESM bundle one.
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
  logLevel: "info",
});
