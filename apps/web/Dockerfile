FROM node:20-alpine AS base

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@latest --activate

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY packages/shared/package.json packages/shared/
COPY apps/web/package.json apps/web/

COPY packages/shared packages/shared
COPY apps/web apps/web

RUN pnpm install --frozen-lockfile || pnpm install

WORKDIR /app/apps/web
ENV NEXT_TELEMETRY_DISABLED 1
RUN pnpm build

EXPOSE 3000

CMD ["pnpm", "--filter", "web", "start"]
