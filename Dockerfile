# syntax=docker/dockerfile:1.7

FROM node:20-alpine AS builder
# Mirrors the repo layout: vite.config.ts imports ../server/index.mjs.
WORKDIR /build/rack-manager
COPY rack-manager/package.json rack-manager/package-lock.json ./
RUN npm ci
COPY server/index.mjs server/generate-svg.mjs ../server/
COPY rack-manager/ ./
RUN npm run build

FROM node:20-alpine AS runtime
WORKDIR /app
COPY --from=builder /build/rack-manager/dist ./dist
COPY --from=builder /build/rack-manager/src/data/initial-data.json ./seed/initial-data.json
COPY server/index.mjs server/generate-svg.mjs ./server/
ENV NODE_ENV=production \
    DATA_DIR=/app/data \
    DIST_DIR=/app/dist \
    SEED_FILE=/app/seed/initial-data.json \
    PORT=8080
EXPOSE 8080
VOLUME ["/app/data"]
CMD ["node", "server/index.mjs"]
