FROM node:20.12.2-alpine AS build
WORKDIR /app
COPY package*.json ./
# Since npm ci had some issues, using npm install instead (note: this is little slower)
RUN apk update && apk upgrade && npm install
COPY . .
RUN npm run build

# Caddy for the redirects and such
FROM caddy:2-alpine

COPY --from=build /app/build /usr/share/caddy

COPY Caddyfile /etc/caddy/Caddyfile

EXPOSE 80