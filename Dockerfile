# Bete — production image
FROM node:22-alpine AS base
WORKDIR /app
# Match the npm major used to write package-lock.json (npm 10 in the base
# image resolves optional peers differently and rejects the lockfile).
RUN npm install -g npm@12 --silent

FROM base AS deps
COPY package.json package-lock.json ./
# postinstall runs `prisma generate`, which needs the schema — skip scripts
# here; the builder stage generates explicitly.
RUN npm ci --ignore-scripts

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# The build stage has no Fly secrets; env validation only needs plausible
# shapes here (a live DB / real secrets are runtime concerns). The runner
# never sees these values.
ENV DATABASE_URL="postgresql://build:build@localhost:5432/build" \
    SESSION_SECRET="build-time-placeholder-secret" \
    PUBLIC_URL="http://localhost:3000"
RUN npx prisma generate && npm run build

FROM base AS runner
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY package.json next.config.ts prisma.config.ts ./
COPY prisma ./prisma
COPY i18n ./i18n
COPY messages ./messages
COPY lib/generated ./lib/generated

EXPOSE 3000
CMD ["npx", "next", "start", "-p", "3000"]
