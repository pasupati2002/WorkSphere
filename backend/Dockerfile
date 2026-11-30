FROM node:22-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:22-alpine AS production
ENV NODE_ENV=production
WORKDIR /app

COPY package*.json ./
RUN npm ci && npm cache clean --force

COPY --from=build /app/dist ./dist
COPY database ./database
COPY scripts ./scripts
COPY tsconfig.json ./

RUN mkdir -p /app/storage/uploads \
    && chown -R node:node /app

USER node

EXPOSE 5000
CMD ["node", "dist/server.js"]
