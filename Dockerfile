# Multi-stage build producing a small standalone Next.js server for the public website (Vercel is the
# primary target; see README.md).
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# The build reads published content from the database to pre-render pages; rewrites/CSP read the URLs.
ARG DATABASE_URL
ARG BACKEND_URL
ARG ADMIN_URL
ENV DATABASE_URL=$DATABASE_URL BACKEND_URL=$BACKEND_URL ADMIN_URL=$ADMIN_URL NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-alpine AS run
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S app && adduser -S app -G app
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
USER app
EXPOSE 3000
CMD ["node", "server.js"]
