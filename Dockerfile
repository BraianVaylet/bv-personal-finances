# syntax=docker/dockerfile:1

# BV Personal Finances — contenedor único: la API (Hono) sirve /api y el build del frontend.
# La persistencia es MongoDB externa (MONGODB_URI), no un volumen local.
# Multi-stage: (1) deps, (2) build del web, (3) runner slim.

# ── Base común ──
FROM node:20-bookworm-slim AS base
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH
RUN corepack enable
WORKDIR /app

# ── Dependencias ──
FROM base AS deps
# Copiar solo manifests para cachear la instalación.
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY packages/shared/package.json packages/shared/
COPY packages/api/package.json packages/api/
COPY packages/web/package.json packages/web/
RUN pnpm install --frozen-lockfile

# ── Build (web → packages/web/dist, api → packages/api/dist) ──
FROM deps AS build
COPY . .
RUN pnpm --filter @bv/web build && pnpm --filter @bv/api build

# ── Runner (slim) ──
FROM base AS runner
ENV NODE_ENV=production \
    PORT=8787 \
    WEB_DIST=public

# La API corre compilada (node dist/index.js): boot más rápido y menos RAM que tsx.
# node_modules se conserva porque el bundle deja externas las deps nativas (argon2, mongoose).
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages ./packages
COPY --from=build /app/package.json /app/pnpm-workspace.yaml ./

# El frontend se sirve estático desde packages/api/public (WEB_DIST relativo al cwd de la API).
RUN cp -r packages/web/dist packages/api/public \
    && chown -R node:node /app

USER node
WORKDIR /app/packages/api
EXPOSE 8787

# Healthcheck a /api/health (fetch global de Node 20).
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8787)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["pnpm", "start"]
