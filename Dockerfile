# syntax=docker/dockerfile:1

# One image runs everything: the Express API, which also serves the built
# React dashboard. Postgres and the HTTPS proxy run beside it (docker-compose.yml).

ARG NODE_VERSION=26

FROM node:${NODE_VERSION}-alpine AS base
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY api/package.json api/
COPY web/package.json web/

# ── Build: full install, compile the API bundle and the dashboard ────────────
FROM base AS build
RUN npm ci
COPY . .
RUN npm run build

# ── Runtime dependencies: only what the API needs to run ─────────────────────
# --omit=optional as well, because drizzle-orm lists PGlite (dev-only here) as
# an optional peer; without it ~27 MB of unused WebAssembly ships in the image.
FROM base AS prod-deps
RUN npm ci --omit=dev --omit=optional --workspace=api --include-workspace-root=false \
 && npm cache clean --force

# ── Runtime ──────────────────────────────────────────────────────────────────
FROM node:${NODE_VERSION}-alpine AS runtime
ENV NODE_ENV=production \
    PORT=3000 \
    MIGRATIONS_DIR=/app/api/drizzle \
    WEB_DIST_DIR=/app/web/dist
WORKDIR /app

COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/api/package.json ./api/package.json
COPY --from=build /app/api/dist ./api/dist
COPY --from=build /app/api/drizzle ./api/drizzle
COPY --from=build /app/web/dist ./web/dist

USER node
WORKDIR /app/api
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health > /dev/null || exit 1

CMD ["node", "--enable-source-maps", "dist/server.js"]
