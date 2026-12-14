# syntax=docker/dockerfile:1.7
ARG NODE_VERSION=22-bookworm-slim

# ---------- deps: instala dependências (com toolchain para o módulo nativo) ----------
FROM node:${NODE_VERSION} AS deps
WORKDIR /app
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./
RUN npm ci

# ---------- builder: gera o client do Prisma e o build standalone do Next ----------
FROM node:${NODE_VERSION} AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 \
    NEXT_OUTPUT=standalone
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate && npm run build

# ---------- migrator: só o CLI do Prisma, para aplicar migrações no start ----------
FROM node:${NODE_VERSION} AS migrator
WORKDIR /app/migrate
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
COPY package.json /tmp/app-package.json
# Mesmas versões do package.json principal, sem o resto das dependências.
RUN node -e ' \
  const app = require("/tmp/app-package.json"); \
  const pick = (n) => app.dependencies[n] ?? app.devDependencies[n]; \
  require("fs").writeFileSync("package.json", JSON.stringify({ \
    private: true, \
    dependencies: { prisma: pick("prisma"), dotenv: pick("dotenv") }, \
    overrides: app.overrides ?? {} \
  }, null, 2));' \
  && npm install --omit=dev --no-audit --no-fund
COPY prisma ./prisma
COPY prisma.config.ts ./

# ---------- seed (opcional): docker compose --profile seed run --rm seed ----------
FROM builder AS seed
ENV DATABASE_URL=file:/app/data/app.db
CMD ["npx", "prisma", "db", "seed"]

# ---------- runner: imagem final enxuta (alvo padrão: último estágio) ----------
FROM node:${NODE_VERSION} AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    DATABASE_URL=file:/app/data/app.db
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && mkdir -p /app/data && chown node:node /app/data

COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=migrator --chown=node:node /app/migrate ./migrate
COPY --chown=node:node docker-entrypoint.sh ./docker-entrypoint.sh

USER node
EXPOSE 3000
VOLUME ["/app/data"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["node", "server.js"]
