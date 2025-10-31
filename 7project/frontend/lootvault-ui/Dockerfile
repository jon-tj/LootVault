FROM node:20.12.2-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN apk add --no-cache --update git
RUN --mount=type=cache,target=/root/.npm if [ -f package-lock.json ]; then npm ci --no-audit --no-fund; else npm install --no-audit --no-fund; fi
COPY . .
RUN --mount=type=cache,target=/root/.npm npm run build

# Caddy for the redirects and such
FROM caddy:2-alpine

COPY --from=build /app/build /usr/share/caddy

COPY Caddyfile /etc/caddy/Caddyfile

EXPOSE 80