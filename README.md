# BetterTunnels

HTTP/HTTPS development tunnels using BSB, H3, AnyVali, websocket clients, Prisma, and PostgreSQL 18.

## Website and documentation

Run `npm ci` and `npm run site:preview` with Node.js 24 to view the public site at [localhost](http://127.0.0.1:4173/). Set `PORT` to change the preview port. It works without a database or a BetterPortal instance.

Edit [the guides](src/plugins/service-tunnels-admin/site/guides.ts) and run `npm run site:build` to refresh the static output in `dist/site`. Restart the preview if you add or rename a page. Preview pages request no indexing and use the production canonical URLs.

The same templates power BetterPortal. Mount the public GET views for `better-tunnels.landing`, `better-tunnels.downloads`, `better-tunnels.docs` and `better-tunnels.guide` together. The guide mount needs the `:topic` parameter, for example `/docs/:topic`. Dashboard and profile access still use the existing protected routes.

### Website deployment

[The public site](https://tunnels.betterportal.cloud/) runs separately from tunnel traffic and BetterPortal login. `npm run site:production` writes indexable pages, robots.txt and sitemap.xml to `dist/production`. Add guides to the shared list so navigation, search and the sitemap include them.

Build with `docker build -f site/Dockerfile -t bettertunnels-site .` and start with `docker run --rm -p 127.0.0.1:8080:8080 bettertunnels-site`. Run `node scripts/check-site.mjs` to check the container with its production Host header. Use `--live` to check the public HTTPS site.

The BetterTunnels site on Easy1 workflow tests website changes on pull requests. A passing website build on main triggers the website service using the encrypted `BTUNNELS_SITE_EASY1_DEPLOY_URL` secret. The workflow checks the live pages and assets against the tested container. Use the manual workflow on main to retry. To roll back, revert the affected site changes on main and verify that the new deployment passes. No CLI release tag is needed.

## Dev Setup

```powershell
npm install
copy .env.example .env
npm run prisma:generate
npm run build
```

Run `npm test` or `npm run check` after installing dependencies and setting `DATABASE_URL` in your environment or local `.env`. Both commands regenerate the Prisma client and BSB schemas before running the tests. A running database is unnecessary for these tests.

Start PostgreSQL 18 with the included compose file when Docker is available:

```powershell
docker compose up -d postgres
npm run prisma:migrate
```

Run the server:

```powershell
npm run dev
```

Server startup goes through BSB. Do not start a standalone `src/server.ts`.

Run a tunnel:

```powershell
npm run cli -- http 3300
```

Build the release CLI:

```powershell
cd cli
go build -o ..\dist\btunnel.exe .
```

## Notes

- Default domain: `tunnels.betterportal.dev`.
- Anonymous configured prefixes are ignored.
- `btunnel profile` shows account defaults; `btunnel profile set validation cookie|ip|none` and `btunnel profile set ttl 1..168` update them across CLI devices.
- Authed accounts keep 24-hour IP/port URLs, junior accounts get stable short URLs and up to seven days, and senior accounts get stable unvalidated tunnels without expiry.
- The H3/WS runtime is owned by the `service-tunnels-proxy` BSB plugin.
- The release CLI lives in `cli/` and builds to single-file Go binaries for Windows, Linux, and macOS.

## Docker

Build the BSB runtime image with this plugin preloaded:

```powershell
docker build -t better-tunnels:dev .
```

Run it with a production `DATABASE_URL`:

```powershell
docker run --rm -p 8080:8080 -p 8081:8081 -e DATABASE_URL="postgresql://..." better-tunnels:dev
```

## Swarm Deploy

On the server, build local images, run migrations, then deploy the stack:

```bash
docker swarm init
docker build -t bettertunnels-app:latest .
docker build -t bettertunnels-migrate:latest --target build .
docker build -t bettertunnels-caddy:latest -f Dockerfile.caddy .
docker stack deploy -c docker-stack.yml bettertunnels
```

`app` runs two replicas with `start-first` rolling updates. Caddy and Postgres are singletons on this one-node swarm. The stack reuses the original Compose volumes by external name.
