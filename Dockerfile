# One container: the API also serves the built website.
FROM node:24-alpine AS client
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM node:24-alpine
ENV NODE_ENV=production PORT=5001 CLIENT_DIST=/app/client/dist
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/ ./
COPY --from=client /app/client/dist /app/client/dist
USER node
EXPOSE 5001
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s CMD wget -qO- "http://127.0.0.1:$PORT/api/health" || exit 1
# Migrations are safe to repeat; the server only starts if they succeed.
CMD ["sh", "-c", "node src/database/migrate.js up && exec node src/server.js"]
