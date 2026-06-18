# Frontend image: build the SPA, serve it with nginx (also proxies /api to the API container).
# Build context = ./frontend
FROM node:20-alpine AS build
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@8.11.0 --activate
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages/webapp/package.json ./packages/webapp/
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm --filter @resumebuilder/webapp build

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/packages/webapp/dist /usr/share/nginx/html
EXPOSE 80
