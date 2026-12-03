# syntax=docker/dockerfile:1.7
#
# Review Request Automator — one image for the web app, the sending worker and the setup script.
#   docker build -t review-request-automator .
#
# Behind a corporate proxy with its own CA, pass the certificate as a build secret:
#   docker build --secret id=ca_cert,src=/path/to/ca.pem .

ARG NODE_IMAGE=node:22-alpine

# ---- 1. Dependencies (cached until package-lock.json changes) ----
FROM ${NODE_IMAGE} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    --mount=type=secret,id=ca_cert \
    if [ -f /run/secrets/ca_cert ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/ca_cert; fi; \
    npm ci --no-audit --no-fund

# ---- 2. Build: Next.js standalone server + bundled worker/setup scripts ----
FROM ${NODE_IMAGE} AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# Canonical URLs on pages that are pre-rendered at build time (docs, legal) use the public URL.
ARG PUBLIC_APP_URL
ENV PUBLIC_APP_URL=${PUBLIC_APP_URL}
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# public/ may be missing from the checkout (git doesn't keep empty folders), but the runtime stage copies it.
RUN mkdir -p public
# next/font downloads the Poppins font from Google Fonts here, so the build needs internet access.
RUN --mount=type=secret,id=ca_cert \
    if [ -f /run/secrets/ca_cert ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/ca_cert; fi; \
    npm run build && npm run build:scripts

# ---- 3. Runtime: only what's needed to run, as a non-root user ----
FROM ${NODE_IMAGE} AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN addgroup -S -g 1001 app && adduser -S -u 1001 -G app app

COPY --from=builder --chown=app:app /app/.next/standalone ./
COPY --from=builder --chown=app:app /app/.next/static ./.next/static
COPY --from=builder --chown=app:app /app/public ./public
COPY --from=builder --chown=app:app /app/dist-scripts ./scripts

USER app
EXPOSE 3000

# Liveness only (doesn't depend on Appwrite). The worker service turns this off in compose.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# Web app by default. Worker: node scripts/worker.mjs · Setup: node scripts/setup-appwrite.mjs
CMD ["node", "server.js"]
