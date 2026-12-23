FROM oven/bun:1-alpine

WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

COPY app.js sheet-parser.js logger.js ./
COPY views ./views

ENV NODE_ENV=production
EXPOSE 3001

CMD ["bun", "run", "app.js"]
