FROM node:24-alpine AS builder

WORKDIR /app

RUN npm install -g pnpm@12.30.1

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/server/package.json ./apps/server/package.json
COPY apps/web/package.json ./apps/web/package.json
COPY packages/common/package.json ./packages/common/package.json

RUN pnpm install --frozen-lockfile

COPY . .

RUN pnpm build \
 && pnpm install --frozen-lockfile --prod

FROM node:24-alpine AS runner

WORKDIR /app
RUN mkdir -p /app/data

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/server/package.json ./apps/server/package.json
COPY --from=builder /app/apps/server/node_modules ./apps/server/node_modules
COPY --from=builder /app/apps/server/dist ./apps/server/dist
COPY --from=builder /app/apps/web/build ./apps/web/build
COPY --from=builder /app/packages/common/package.json ./packages/common/package.json
COPY --from=builder /app/packages/common/dist ./packages/common/dist
COPY plugins ./plugins

ENV NODE_ENV="production"
ENV DATA_PATH="/app/data"
ENV MAX_FILE_SIZE_MB="100"

CMD ["node", "./apps/server/dist/app.js"]
