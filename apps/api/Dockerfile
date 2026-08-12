FROM node:20-alpine AS base

WORKDIR /app

# Install pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY packages/shared/package.json packages/shared/
COPY packages/crypto/package.json packages/crypto/
COPY apps/api/package.json apps/api/

COPY packages/shared packages/shared
COPY packages/crypto packages/crypto
COPY apps/api apps/api

RUN pnpm install --frozen-lockfile || pnpm install

# Generate Prisma Client & Build
WORKDIR /app/apps/api
RUN npx prisma generate
WORKDIR /app
RUN pnpm build

EXPOSE 4000

CMD ["pnpm", "--filter", "api", "start"]
