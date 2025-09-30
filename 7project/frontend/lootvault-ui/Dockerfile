FROM node:20.12.2-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN apk update && apk upgrade && npm ci
COPY . .
RUN npm run build

# Caddy for the redirects and such
FROM caddy:2-alpine

COPY --from=build /app/build /usr/share/caddy

COPY Caddyfile /etc/caddy/Caddyfile

EXPOSE 80

# HEALTHCHECK CMD wget -qO- http://localhost/health || exit 1
