FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --include=dev --ignore-scripts --no-audit --no-fund
COPY tsconfig.json ./
COPY scripts/site.ts scripts/
COPY src/plugins/service-tunnels-admin/site/ src/plugins/service-tunnels-admin/site/
COPY src/plugins/service-tunnels-admin/assets/site.css src/plugins/service-tunnels-admin/assets/
COPY logos/favicon/favicon.svg logos/favicon/apple-touch-icon.png logos/favicon/
COPY logos/png/bettertunnels-square-light-1024x1024.png logos/png/
COPY site/inter.woff2 site/Inter-LICENSE.txt site/
RUN npm run site:production

FROM caddy:2-alpine
COPY site/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist/production/ /srv/
USER 1000:1000
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
