# ---------- Etapa 1: instalar dependencias y compilar ----------
FROM node:24-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN npm run build

# ---------- Etapa 2: imagen de ejecución ----------
FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/src ./src
COPY package.json tsconfig.json typeorm.config.ts ./

EXPOSE 3000

# Aplica las migraciones pendientes y luego inicia la API.
CMD ["sh", "-c", "npm run migration:run && node dist/main"]
