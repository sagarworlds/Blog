# Build stage
FROM node:22-alpine AS build
WORKDIR /app

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ .
RUN npm run build

# Runtime stage (Angular SSR Node server with optional /api & /uploads proxy)
FROM node:22-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000

COPY --from=build /app/dist/frontend ./dist/frontend
EXPOSE 4000

CMD ["node", "dist/frontend/server/server.mjs"]
