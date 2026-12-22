# Многостадийная сборка: deps → build → runner.
# Запуск: docker build -t nuxt-sandbox-template . && docker run -p 3000:3000 nuxt-sandbox-template

FROM node:24-alpine AS deps
WORKDIR /app
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
COPY package.json yarn.lock .yarnrc.yml ./
RUN corepack enable && yarn install --immutable

FROM node:24-alpine AS build
WORKDIR /app
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN corepack enable && yarn build

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000
COPY --from=build /app/.output ./.output
# SQL-миграции БД-слоёв: авто-миграции при старте резолвят папку от cwd (migrations/note/sqlite).
COPY --from=build /app/layers/note/infrastructure/migrations ./migrations/note
EXPOSE 3000
# curl в alpine-образе нет — проверяем встроенным fetch из Node.
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD node -e "fetch('http://127.0.0.1:3000/').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["node", ".output/server/index.mjs"]
