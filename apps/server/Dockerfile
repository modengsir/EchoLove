FROM node:20-bookworm-slim AS base
WORKDIR /app
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

FROM base AS deps
COPY package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/server/package.json apps/server/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN pnpm install --filter @echolove/server... --frozen-lockfile=false

FROM deps AS builder
COPY packages/shared packages/shared
COPY apps/server apps/server
RUN pnpm --filter @echolove/server prisma:generate
RUN pnpm --filter @echolove/shared build
RUN pnpm --filter @echolove/server build

FROM node:20-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable
COPY --from=builder /app/package.json /app/pnpm-workspace.yaml /app/tsconfig.base.json ./
COPY --from=builder /app/node_modules node_modules
COPY --from=builder /app/packages/shared/package.json packages/shared/package.json
COPY --from=builder /app/packages/shared/dist packages/shared/dist
COPY --from=builder /app/apps/server/package.json apps/server/package.json
COPY --from=builder /app/apps/server/dist apps/server/dist
COPY --from=builder /app/apps/server/prisma apps/server/prisma
WORKDIR /app/apps/server
EXPOSE 3001
CMD ["sh", "-c", "pnpm prisma:migrate:deploy && node dist/main.js"]
