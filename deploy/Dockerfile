# Dockerfile: the public demo of CinemaReserve: one Node process that serves the API and the built Angular app on port
# 3000. Built on the server by deploy/release.sh, with the root of the repository as the context. The Node image is the
# one other apps of the server use, so its layers are there already. SQLite comes as a ready binary of the sqlite3
# package; the check after the installation stops the build when it does not load.
FROM node:26-alpine@sha256:c6ad9e9c1d80f6eb607c26b4b0a132ff7a2344fad1c78ea3baa2a7d4c8de6d94 AS base
WORKDIR /app

FROM base AS frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend .
RUN NODE_OPTIONS=--max-old-space-size=1536 NG_CLI_ANALYTICS=false npx ng build

FROM base AS packages
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && node -e "require('sqlite3')"

FROM base
COPY --from=packages /app/node_modules node_modules
COPY backend/package.json ./
COPY backend/src src
COPY frontend/src/i18n i18n
COPY --from=frontend /app/dist/frontend/browser public
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --retries=3 --start-period=60s CMD wget -q -O /dev/null http://127.0.0.1:3000/api/health
# The young part of the heap stays small: garbage is collected more often and building the sample data stays far below
# the memory of compose.yaml.
CMD ["node", "--max-semi-space-size=2", "src/server.js"]
