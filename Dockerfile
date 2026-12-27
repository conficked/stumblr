FROM node:24-bookworm-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:24-bookworm-slim AS builder
WORKDIR /app
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:24-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
ENV STUMBLR_DB_PATH=/var/data/stumblr-ops.sqlite
# Keep-alive must outlast Render/Cloudflare proxy idle timeouts (~100 s); Node's 5 s default closes sockets the proxy still reuses (502s).
ENV KEEP_ALIVE_TIMEOUT=120000
ENV STUMBLR_PREVIEW_WORKER=/app/preview-worker.cjs

RUN groupadd --system --gid 1001 stumblr \
  && useradd --system --uid 1001 --gid stumblr stumblr \
  && mkdir -p /var/data \
  && chown stumblr:stumblr /var/data

COPY --from=builder --chown=stumblr:stumblr /app/public ./public
COPY --from=builder --chown=stumblr:stumblr /app/.next/standalone ./
COPY --from=builder --chown=stumblr:stumblr /app/.next/static ./.next/static
COPY --from=builder --chown=stumblr:stumblr /app/db/migrations ./db/migrations

COPY --from=builder --chown=stumblr:stumblr /app/scripts/runtime-timing.mjs ./runtime-timing.mjs
USER stumblr
VOLUME ["/var/data"]
EXPOSE 3000
CMD ["node", "--import", "./runtime-timing.mjs", "server.js"]
