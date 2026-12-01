# Classroom Stack: the web app and its server in one image (self-hosting, and the hosted service).
#   docker compose up -d        (see docker-compose.yml and docs/self-host.md)
# Licensed under the GNU AGPL, version 3 (see LICENSE). The app's fonts are free ones (SIL OFL).

# The web app's build is the same for every kind of computer, so it runs on the builder's own platform
# (fast, even when the image is for a Raspberry Pi); only the server's stages run as the target.
FROM --platform=$BUILDPLATFORM node:26-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/
COPY packages/core/package.json packages/core/
COPY packages/catalog/package.json packages/catalog/
COPY packages/templates/package.json packages/templates/
COPY server/package.json server/
COPY apps/site/package.json apps/site/
RUN npm ci --ignore-scripts --workspace apps/web --workspace server --include-workspace-root=false
COPY apps/web apps/web
COPY packages packages
COPY server server
RUN npm run build --workspace apps/web

# Only the server's own dependencies go into the final image (scripts/prune-server-deps.mjs removes the
# other workspaces' build tools that npm brings along). They're plain JavaScript, so they install on the
# builder's platform too, and the image builds for arm64 (Raspberry Pi) without emulation. If one ever
# brings native code, the prune script stops the build: then drop this stage's --platform.
FROM --platform=$BUILDPLATFORM node:26-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/core/package.json packages/core/
COPY packages/catalog/package.json packages/catalog/
COPY packages/templates/package.json packages/templates/
COPY server/package.json server/
COPY apps/web/package.json apps/web/
COPY apps/site/package.json apps/site/
RUN npm ci --ignore-scripts --omit=dev --workspace server --include-workspace-root=false
COPY scripts/prune-server-deps.mjs /tmp/
RUN node /tmp/prune-server-deps.mjs && mkdir -p /out/data

FROM node:26-bookworm-slim
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8787 DATA_DIR=/data WEB_DIR=/app/apps/web/dist
WORKDIR /app
# the server's dependencies, wherever npm put them (some live in a workspace's own node_modules)
COPY --from=deps /app ./
COPY packages ./packages
COPY server/src ./server/src
COPY --from=build /app/apps/web/dist ./apps/web/dist
# the data folder, owned by the server's user (copied rather than made, so nothing runs as the target)
COPY --from=deps --chown=node:node /out/data /data
USER node
VOLUME /data
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD ["node", "-e", "fetch('http://127.0.0.1:8787/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server/src/index.ts"]
