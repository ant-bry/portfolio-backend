# portfolio-backend

The content backend for the [portfolio](../portfolio) Flutter app:

- **`api/`** — a REST API (Node.js, Express 5, TypeScript) that serves everything the portfolio
  shows — profile, social links, stats, skills, projects, experience — from PostgreSQL.
- **`web/`** — an admin dashboard (React, Vite) for editing that content in the browser.
- **`shared/`** — the validation schemas and types both of them use, so a rule like “a project
  title is at most 80 characters” lives in exactly one place.

In production it's one Docker image: the API also serves the dashboard's built files.

```
                         ┌──────────────── Docker host ────────────────┐
 Flutter app ──GET──┐    │                                             │
                    ├──► │  Caddy (HTTPS) ──► app :3000 ──► Postgres   │
 Browser (admin) ───┘    │                    ├ /api/*  REST API       │
                         │                    └ /*      dashboard      │
                         └─────────────────────────────────────────────┘
```

## Quick start

Requires Node.js 24+ (`.nvmrc` pins 26). Nothing else — locally the API uses
[PGlite](https://pglite.dev), real Postgres running in-process, so you don't need a database
server or Docker.

```bash
npm install
npm run dev
```

|                 | URL                                      |
| --------------- | ---------------------------------------- |
| Admin dashboard | http://localhost:5173 (password `admin`) |
| API             | http://localhost:3000/api/portfolio      |

On first boot the database is created in `api/.data/pglite` and seeded with the content from the
Flutter app's `portfolio_config.dart`. Delete that folder to start over.

To use your own settings locally, copy `api/.env.example` to `api/.env`.

**Neon:** this repo is linked to a Neon project (`neon.ts`; the link itself is in the gitignored
`.neon` file). `neon init` or `neon env pull` writes the branch's `DATABASE_URL` to `.env.local`,
also gitignored. When that file exists, `npm run dev` uses Neon instead of PGlite. Values in
`api/.env` still take precedence, and deleting `.env.local` switches back to PGlite.

## Project layout

```
api/
  src/
    server.ts                 entry point: config → database → migrate → seed → listen
    app.ts                    Express app: security headers, CORS, routes, dashboard
    config.ts                 environment variables, validated at startup
    auth/                     admin sign-in (JWT in an httpOnly cookie or Bearer header)
    portfolio/                /api/portfolio, /api/profile and the collection routes
    db/
      schema.ts               tables (Drizzle ORM)
      contract.ts             compile-time check that tables and shared schemas agree
      seed-data.ts            starter content, ported from the Flutter app
  drizzle/                    SQL migrations, generated from schema.ts
  test/                       API tests (Vitest + Supertest, in-memory Postgres)
  requests.http               ready-made requests for the VS Code / JetBrains HTTP client
web/
  src/
    resources.ts              the fields and labels for every list and form
    pages/                    Overview, Profile, one generic page for every collection
    components/               form controls, modal, layout
shared/
  src/schemas.ts              Zod schemas + TypeScript types for every resource
```

## API

Base path: `/api`. All bodies are JSON. Field names match the Flutter domain entities.

| Method   | Path                  | Auth  | Description                                             |
| -------- | --------------------- | ----- | ------------------------------------------------------- |
| `GET`    | `/health`             |       | `200 {"status":"ok"}`, or `503` if the database is down |
| `GET`    | `/portfolio`          |       | Everything the site renders, in one response            |
| `GET`    | `/profile`            |       | The profile                                             |
| `PUT`    | `/profile`            | admin | Replace the profile                                     |
| `GET`    | `/{collection}`       |       | List, in display order                                  |
| `GET`    | `/{collection}/{id}`  |       | One item                                                |
| `POST`   | `/{collection}`       | admin | Create (added at the end) → `201`                       |
| `PUT`    | `/{collection}/{id}`  | admin | Replace                                                 |
| `DELETE` | `/{collection}/{id}`  | admin | Delete → `204`                                          |
| `PUT`    | `/{collection}/order` | admin | Reorder: `{"ids": [3, 1, 2]}` lists every id            |
| `POST`   | `/auth/login`         |       | `{"password": "…"}` → session cookie + `token`          |
| `POST`   | `/auth/logout`        |       | Clears the session cookie                               |
| `GET`    | `/auth/session`       |       | `{"authenticated": bool, "expiresAt": …}`               |

`{collection}` is one of `socials`, `stats`, `skill-groups`, `projects`, `experience`.

**Reading** is public and allowed from any origin (configurable with `CORS_ORIGINS`), so the
Flutter app — web or mobile — can call it directly. `GET /api/portfolio` sends an `ETag`, so
re-fetching unchanged content costs an empty `304`.

**Writing** needs the admin session. The dashboard uses an httpOnly cookie; scripts can send the
`token` from the login response as a Bearer header:

```bash
TOKEN=$(curl -s localhost:3000/api/auth/login -H 'Content-Type: application/json' \
  -d '{"password":"admin"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')

curl localhost:3000/api/stats -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"value":"20+","label":"Apps shipped"}'
```

**Errors** always look like this (`fields` only on validation errors):

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Some fields are invalid",
    "fields": {
      "title": ["Required"],
      "liveUrl": ["Enter a full link starting with https://, mailto: or tel:"]
    }
  }
}
```

Two fields differ in type from the Flutter entities: `icon` is a Material icon **name**
(`"code_rounded"`), and `accent` is a hex string (`"#5B6CFF"`). `avatarAsset` / `imageAsset` are
`avatarUrl` / `imageUrl`, holding either a URL or a Flutter asset path.

## Configuration

Read from environment variables (and `api/.env` locally). The server refuses to start in
production if a required value is missing or too weak.

| Variable            | Default            | Notes                                                     |
| ------------------- | ------------------ | --------------------------------------------------------- |
| `NODE_ENV`          | `development`      | `production` in the Docker image                          |
| `PORT` / `HOST`     | `3000` / `0.0.0.0` |                                                           |
| `DATABASE_URL`      | —                  | **Required in production.** Unset → embedded PGlite       |
| `ADMIN_PASSWORD`    | `admin` (dev only) | **Required in production**, 12+ characters                |
| `JWT_SECRET`        | dev-only value     | **Required in production**, 32+ characters                |
| `SESSION_TTL_HOURS` | `168`              | How long a sign-in lasts                                  |
| `CORS_ORIGINS`      | `*`                | Origins allowed to _read_ from a browser, comma-separated |
| `TRUST_PROXY`       | `0`                | Reverse proxies in front of the app (`1` behind Caddy)    |
| `SEED_ON_EMPTY`     | `true`             | Seed starter content into a brand-new database            |
| `LOG_LEVEL`         | `debug` / `info`   | `fatal` … `trace`, or `silent`                            |
| `WEB_DIST_DIR`      | —                  | Built dashboard to serve at `/` (set in the Docker image) |
| `PGLITE_DATA_DIR`   | `.data/pglite`     | Local database folder; `memory://` for a throwaway one    |
| `MIGRATIONS_DIR`    | `drizzle`          |                                                           |

## Changing the data model

1. Edit `shared/src/schemas.ts` (validation and types) **and** `api/src/db/schema.ts` (table).
   `npm run typecheck` fails until the two agree.
2. `npm run db:generate` writes a migration to `api/drizzle/`. Commit it.
3. Add the field to the matching config in `web/src/resources.ts` so the dashboard can edit it.

Migrations run automatically every time the server starts.

## Deploying for free (Render + Neon)

[`render.yaml`](render.yaml) deploys the Docker image to a free [Render](https://render.com) web
service, with the database on a free [Neon](https://neon.com) Postgres. Render provides HTTPS, so
`docker-compose.yml` and Caddy aren't used.

1. **Database:** create a Neon project in **AWS US West 2 (Oregon)**, the same region as the
   Render service. Copy its connection string with **Connection pooling off**, and change the
   end to `?sslmode=verify-full`:

   ```
   postgresql://neondb_owner:…@ep-….us-west-2.aws.neon.tech/neondb?sslmode=verify-full
   ```

2. **Code:** push this repository to GitHub.
3. **Service:** in Render, **New → Blueprint**, pick the repository, and fill in the two values
   it asks for: `DATABASE_URL` (step 1) and `ADMIN_PASSWORD` (12+ characters). `JWT_SECRET` is
   generated for you.

The first deploy builds the image, then the server migrates and seeds the empty database. After
that, every push to `main` redeploys once CI passes.

- Dashboard: `https://portfolio-backend-xxxx.onrender.com`
- API: `https://portfolio-backend-xxxx.onrender.com/api/portfolio`

**Free-plan limits:**

- **Sleep:** the service stops after 15 minutes without traffic, and the next request waits
  about a minute while it starts. To keep it awake, have a free uptime monitor (UptimeRobot,
  cron-job.org) request `/` every 10 minutes. One service running all month fits in Render's
  750 free hours. Point the monitor at `/` and not `/api/health`: the health check queries
  Postgres, which keeps Neon awake and uses up its monthly compute hours.
- **Database:** Neon's free plan includes 1 GB of storage and 100 compute-hours a month. Neon
  suspends the database after a few idle minutes, so only real API traffic uses those hours.
  Back it up with `pg_dump "$DATABASE_URL" > backup.sql`.

## Deploying to a server

The stack in `docker-compose.yml` runs on any Linux server with Docker — a $5–6/month VPS from
DigitalOcean, Hetzner, Linode, Vultr, Lightsail, etc. is plenty.

1. **DNS:** point a domain, e.g. `api.yourname.dev`, at the server's IP (an `A` record).
2. **Server:** install Docker ([get.docker.com](https://get.docker.com)) and open ports 80 and 443.
3. **Code and settings:**

   ```bash
   git clone <your-repo-url> portfolio-backend && cd portfolio-backend
   cp .env.example .env
   nano .env     # DOMAIN, plus three secrets from: openssl rand -hex 32
   ```

4. **Start it:**

   ```bash
   docker compose up -d --build
   docker compose logs -f app     # watch it migrate, seed and start
   ```

Caddy fetches the HTTPS certificate on the first request. Then:

- Dashboard: `https://api.yourname.dev`
- API: `https://api.yourname.dev/api/portfolio`

No domain yet? Set `DOMAIN=:80` to serve plain HTTP on the server's IP while you test.

### Day-to-day operations

```bash
# Deploy a new version
git pull && docker compose up -d --build

# Logs (JSON lines)
docker compose logs -f app

# Back up the database
docker compose exec -T db pg_dump -U portfolio portfolio > backup-$(date +%F).sql

# Restore a backup into an empty database
docker compose exec -T db psql -U portfolio portfolio < backup-2026-12-10.sql
```

Postgres data lives in the `db-data` Docker volume and survives rebuilds and restarts.
`docker compose down -v` **deletes it**.

### Without Docker

If you'd rather use an existing Postgres and reverse proxy:

```bash
npm ci && npm run build
cd api
NODE_ENV=production DATABASE_URL=… ADMIN_PASSWORD=… JWT_SECRET=… \
  WEB_DIST_DIR=../web/dist TRUST_PROXY=1 node --enable-source-maps dist/server.js
```

Run that under systemd or pm2, and proxy your domain to port 3000 with nginx or Caddy.

## The Flutter app

[`../portfolio`](../portfolio) reads everything from `GET /api/portfolio` with Dio
(`lib/core/network/` and `lib/features/portfolio/data/` there): timeouts, retries on transient
failures, typed errors, and pull-to-refresh that keeps content on screen. See its README's
_Networking_ section.

- **Locally**: `npm run dev` here, then `make dev` there. It uses `http://localhost:3000`
  (`10.0.2.2` from the Android emulator).
- **Production**: build it with your API's address, e.g.
  `make web API_BASE_URL=https://api.yourname.dev`. The site reads cross-origin, which the
  default `CORS_ORIGINS=*` allows.
- **Changing the API's response shape** means updating the app's models in
  `lib/features/portfolio/data/models/` and re-capturing its test fixture
  (`test/fixtures/portfolio_response.json`) from `GET /api/portfolio`.
- **Icons** are sent by Material name. The app maps the names offered in the dashboard
  (`ICON_SUGGESTIONS` in `shared/src/collections.ts`) in
  `lib/features/portfolio/data/mappers/value_mappers.dart`; add new names to both.

## Scripts

Run from the repository root.

| Command               | What it does                                                 |
| --------------------- | ------------------------------------------------------------ |
| `npm run dev`         | API on :3000 (restarts on change) + dashboard on :5173       |
| `npm test`            | API tests against an in-memory Postgres                      |
| `npm run typecheck`   | TypeScript in all three packages                             |
| `npm run lint`        | ESLint                                                       |
| `npm run format`      | Prettier                                                     |
| `npm run check`       | format check + lint + typecheck + tests — run before pushing |
| `npm run build`       | `api/dist/server.js` + `web/dist/`                           |
| `npm start`           | Run the built API                                            |
| `npm run db:generate` | Write a migration after changing `api/src/db/schema.ts`      |

CI (`.github/workflows/ci.yml`) runs `check`, the build and a Docker image build on every push
and pull request.

`npm audit` reports a moderate advisory in an old esbuild that `drizzle-kit` bundles. It only
affects esbuild's dev server, which drizzle-kit never starts, and it isn't in the production
image — the suggested “fix” downgrades drizzle-kit, so leave it until drizzle-kit updates.
