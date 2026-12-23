FROM oven/bun:1-alpine

WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

COPY --chown=bun:bun app.js sheet-parser.js logger.js ./
COPY --chown=bun:bun views ./views
RUN apk add --no-cache tzdata su-exec \
    && mkdir -p /app/logs \
    && chown -R bun:bun /app

ENV NODE_ENV=production
EXPOSE 3001

CMD ["sh", "-c", "mkdir -p /app/logs && chown -R bun:bun /app/logs && exec su-exec bun bun run app.js"]