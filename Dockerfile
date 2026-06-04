# syntax=docker/dockerfile:1.7

# -------------------------
# 1. Dependencies stage
# -------------------------
FROM node:20-slim AS deps
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@9.15.3 --activate

COPY package.json pnpm-lock.yaml ./

RUN --mount=type=cache,target=/pnpm/store \
    pnpm config set store-dir /pnpm/store && \
    pnpm install --frozen-lockfile

# -------------------------
# 2. Builder stage
# -------------------------
FROM node:20-slim AS builder
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@9.15.3 --activate

ARG NEXT_PUBLIC_SALEOR_API_URL
ARG NEXT_PUBLIC_SALEOR_AUTH_TOKEN_KEY=uat
ARG NEXT_PUBLIC_SALEOR_AUTH_ACCOUNT_KEY=account
ARG NEXT_PUBLIC_SALEOR_CHANNEL=default-channel
ARG NEXT_PUBLIC_SALEOR_RESET_PASSWORD_URL
ARG NEXT_PUBLIC_APP_ENV=production
ARG NEXT_PUBLIC_API_TIMEOUT=30000
ARG SALEOR_API_TOKEN
ARG API_PROD_URL=http://localhost:3000/api/

COPY . .
COPY --from=deps /app/node_modules ./node_modules

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
ENV NEXT_PUBLIC_SALEOR_API_URL=$NEXT_PUBLIC_SALEOR_API_URL
ENV NEXT_PUBLIC_SALEOR_AUTH_TOKEN_KEY=$NEXT_PUBLIC_SALEOR_AUTH_TOKEN_KEY
ENV NEXT_PUBLIC_SALEOR_AUTH_ACCOUNT_KEY=$NEXT_PUBLIC_SALEOR_AUTH_ACCOUNT_KEY
ENV NEXT_PUBLIC_SALEOR_CHANNEL=$NEXT_PUBLIC_SALEOR_CHANNEL
ENV NEXT_PUBLIC_SALEOR_RESET_PASSWORD_URL=$NEXT_PUBLIC_SALEOR_RESET_PASSWORD_URL
ENV NEXT_PUBLIC_APP_ENV=$NEXT_PUBLIC_APP_ENV
ENV NEXT_PUBLIC_API_TIMEOUT=$NEXT_PUBLIC_API_TIMEOUT
ENV SALEOR_API_TOKEN=$SALEOR_API_TOKEN
ENV API_PROD_URL=$API_PROD_URL

RUN rm -rf .next

RUN pnpm build
RUN CI=true pnpm prune --prod

# -------------------------
# 3. Production runtime
# -------------------------
FROM node:20-slim AS runner
WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN groupadd -r nextjs && useradd -r -g nextjs nextjs

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/next.config.js ./next.config.js

RUN chown -R nextjs:nextjs /app

USER nextjs
EXPOSE 3000

CMD ["node_modules/.bin/next", "start"]
