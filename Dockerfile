FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

FROM node:20-alpine
WORKDIR /app
RUN addgroup -S forge && adduser -S forge -G forge
COPY --from=builder /app/node_modules ./node_modules
COPY . .
RUN chown -R forge:forge /app
USER forge
EXPOSE 3200
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -qO- http://localhost:3200/api/health || exit 1
CMD ["node", "server.js"]
