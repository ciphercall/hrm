# HRM ERP — fleet deployment package

Production-style container build for the HRM ERP Laravel 8 + React/Vite 5
monorepo, wired for the on-demand fleet (`on-demand-gatekeeper`) as the demo
project `hrm` (public host `https://hrm.ciphercall.dev`, internal port `8108`).

```
Cloudflare tunnel → fleet gatekeeper :8010 → 127.0.0.1:8108 (web, nginx, :80)
                                                        │  "/"        → React SPA (index.html fallback)
                                                        │  "/api/*"   → fastcgi
                                                        │  "/iclock/*"→ fastcgi (unbuffered)
                                                        │  "/images/*"→ uploads volume
                                                        ▼
                                                 api (php-fpm :9000)
                                                        │
                                                        └─ scheduler (same image, schedule:work)

  api / scheduler → fleet-mysql:3306 on the external network `fleet-net`
```

Everything in this directory is additive: no application file is required to
change for the build. The only application-side changes shipped with this
package are the unauthenticated `GET /api/health` route and the de-branding pass.

| File | Purpose |
|---|---|
| `Dockerfile` | multi-stage build: `spa` (npm ci + vite build), `vendor` (composer, no dev), `app` (php-fpm 8.3), `web` (nginx) |
| `nginx.conf` | single-origin edge: SPA at `/`, `/api/*` + `/iclock/*` to `app:9000`, rebuilds Host/scheme for Laravel behind the fleet proxy |
| `php.ini` | production PHP settings (opcache, uploads, memory) |
| `php-fpm.conf` | FPM pool sized for the 1024 MB / 1 CPU cap |
| `docker-entrypoint.sh` | waits for MySQL, normalises `APP_KEY`, derives `JWT_SECRET`, runs `package:discover`; **never migrates**; shared by api + scheduler |
| `docker-compose.yml` | base stack: `api`, `scheduler`, `web`. **No database container, no phpMyAdmin** |
| `docker-compose.fleet.yml` | fleet override: pinned image tags, `fleet.managed`/`fleet.slug` labels, mem/cpu/pid/log caps |
| `.env.example` | template the provisioner renders into `.env` |
| `../.dockerignore` | build-context excludes (repo root) |

---

## 1. Single-origin decision (SPA + API on one hostname)

The frontend is a client-rendered SPA and the API is Laravel; the original
deployment served them from two hosts. Here they share `https://hrm.ciphercall.dev`:

- The `spa` build stage sets `VITE_BACKEND_URL=https://hrm.ciphercall.dev`
  (build arg, inlined by Vite). `frontend/src/services/ServiceBase.js` composes
  axios calls as `${VITE_BACKEND_URL}` + `/api/v1/...`, so every request lands on
  `https://hrm.ciphercall.dev/api/v1/...` — the same origin that served the page.
- `frontend/src/services/integration/attendanceApiBase.js` uses
  `VITE_ATTENDANCE_API_URL` (default `https://attendance.ciphercall.dev`) for the
  companion attendance backend; it is not needed in the same origin, and is only
  used by the ZKTeco pages.
- `nginx.conf` serves the Vite bundle (`/assets/`, `/favicon.svg`,
  `/app-version.json`) and falls back to `index.html` for every non-API path, so
  the React router owns `/`, `/login`, `/dashboard`, `/zkteco/*`, … The Laravel
  **Blade** pages at those exact paths (`resources/views/welcome.blade.php`,
  `/dashboard`, `/login`) are therefore shadowed by the SPA — they are legacy
  scaffolding and the SPA covers them. Laravel's own routes the SPA does **not**
  cover stay reachable: `/api/*`, `/iclock/*` (ZKTeco ADMS), `/app/attendance/*`
  (Android download redirect) and `/searchByempSectorIdShiftId`.
- Laravel returns image URLs as `config('app.url') . '/images/...'`; since
  `APP_URL` is the same hostname, `/images/` is served by the same nginx from the
  shared `hrm-public-images` volume.
- No CORS is involved; `config/cors.php` keeps only local dev origins.

Because both paths are on one origin, `absolute_redirect off` in nginx keeps any
redirect relative (the public entrypoint is `127.0.0.1:8108`, not `:80`).

## 2. What the fleet needs from this package

| Registry field | Value |
|---|---|
| `compose.cwd` | `deploy` |
| `compose.file` | `deploy/docker-compose.yml` |
| `compose.envFile` | `deploy/.env` (rendered from `.env.example`) |
| `compose.fleetOverride` | `deploy/docker-compose.fleet.yml` |
| `compose.projectName` | `hrm` |
| `compose.service` | `api` (php-fpm — this is what `exec -T api` hits) |
| `routes[0].upstreamPort` | `8108` (published by `web` on `127.0.0.1`) |
| `health.url` | `http://127.0.0.1:8108/api/health` → `200` (`{"ok":true}`) |
| `database.mode` | `shared` |
| `database.engine` | `mysql` |
| `database.name` / `user` | `hrm` / `hrm` |
| `database.migrate` | `php artisan migrate --force` |
| `database.seed` | `php artisan db:seed --force` (`seedMode: if-empty`) |
| `env.template` | `deploy/.env.example` |
| `env.generated` | `["APP_KEY", "JWT_SECRET"]` |
| `build.images` | `hrm/app` **and** `hrm/web` |
| `build.imagePrefix` | `hrm` |

`GET /api/health` is the fleet health probe. It is unauthenticated, touches no
database and answers `200 {"ok":true}` as soon as PHP-FPM + Laravel routing work
(the `api` middleware group applies only the throttle + Sanctum stateful
middleware). Database readiness is proven by the migrate/seed steps; a strict
end-to-end check can be run manually against `/api/v1/a/login` (see §5).

> **Before enabling:** commit and push this package to the branch the fleet
> deploys (`main`). The provisioner runs `git reset --hard origin/main` and
> `git clean -fd`, which deletes untracked files — an uncommitted `deploy/`
> would disappear from the VPS checkout.
>
> **`.gitignore` trap:** never add a bare `docker-compose.yml` pattern to
> `.gitignore`; the committed files under `deploy/` must survive a fresh import.
> After any fresh import, diff `git ls-files` against the working tree.

## 3. Build

The build context is the **repository root**, so both compose files live in
`deploy/` and use `context: ..` (relative to `deploy/`, which the registry sets
as `compose.cwd`).

```bash
# from the repository root (hrm/)
export FLEET_IMAGE_TAG="$(git rev-parse --short HEAD)"

docker compose \
  -f deploy/docker-compose.yml \
  -f deploy/docker-compose.fleet.yml \
  --env-file deploy/.env \
  -p hrm \
  build
```

* `app`, scheduler share `hrm/app:<tag>`; `web` is the second target of the same
  Dockerfile and is tagged `hrm/web:<tag>`.
* Build arguments: `GIT_SHA` (baked into `.hrm-image-sha` + OCI label),
  `VITE_BACKEND_URL` (defaults to `${APP_URL}`), `VITE_ATTENDANCE_API_URL`
  (defaults to `${INTEGRATION_ZKTECO_BASE_URL}`),
  `VITE_GOOGLE_MAPS_API_KEY`, `VITE_GOOGLE_MAPS_MAP_ID`. The fleet provisioner
  exports `FLEET_IMAGE_TAG` but does not pass `GIT_SHA`; the compose default
  `GIT_SHA=unknown` is used in that case (the image tag carries the SHA).
* `npm ci` runs in the `spa` stage against `frontend/package-lock.json`; the
  backend's committed mix assets (`backend/public/css`, `backend/public/js`) are
  used as-is, no Laravel Mix build runs in the image.
* Expected build time: 3–6 min on the VPS (fleet cap is 15 min). Image size:
  **~450–600 MB** (`hrm/app`, mostly `vendor/` + the committed sample images;
  `hrm/web` adds the Vite bundle and the same `public/` tree).

## 4. Run

```bash
docker compose \
  -f deploy/docker-compose.yml \
  -f deploy/docker-compose.fleet.yml \
  --env-file deploy/.env \
  -p hrm \
  up -d --force-recreate
```

The external network and the shared MySQL must already exist
(`docker network create fleet-net`, `deploy/fleet-db.compose.yml` in the
gatekeeper repo, database + user created by the provisioner).

Stop (keeps the volumes `hrm-storage` and `hrm-public-images` — never `down -v`):

```bash
docker compose -f deploy/docker-compose.yml -f deploy/docker-compose.fleet.yml \
  --env-file deploy/.env -p hrm down
```

## 5. Health checks

```bash
# fleet health endpoint (what the provisioner polls, expects exactly 200)
curl -sS http://127.0.0.1:8108/api/health              # {"ok":true}

# nginx-only liveness (used by the compose healthcheck of `web`)
curl -sS http://127.0.0.1:8108/healthz                 # ok

# SPA bundle + history fallback (must all be 200 text/html)
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8108/
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8108/login

# strict "PHP + MySQL + sessions/tokens" probe (manual; needs seeded data)
curl -sS -o /dev/null -w '%{http_code}\n' \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@demo.local","password":"1234"}' \
  http://127.0.0.1:8108/api/v1/a/login
```

Public URL once the fleet route is enabled:
`https://hrm.ciphercall.dev/` (SPA), `https://hrm.ciphercall.dev/api/health`.

## 6. Migrations and seed data

The fleet runs these through the running `api` container (900 s timeout per
step, with retries):

```bash
docker compose -f deploy/docker-compose.yml \
  -f deploy/docker-compose.fleet.yml --env-file deploy/.env -p hrm \
  exec -T api php artisan migrate --force

docker compose ... exec -T api php artisan db:seed --force
```

* The image entrypoint **never** migrates, even if `RUN_MIGRATIONS=true`
  (it logs that the fleet owns the step).
* `database/migrations` holds the full HRM schema (142 migrations). The restored
  schema has **no** `sessions`, `cache` or `jobs` table (only `failed_jobs`), so
  the app runs with `SESSION_DRIVER=file`, `CACHE_DRIVER=file` and
  `QUEUE_CONNECTION=sync` — see §7 risk 2.
* `DatabaseSeeder` runs `CountrySeeder`, `DivisionSeeder`, `DistrictSeeder`,
  `UpazilaSeeder`, `RolePermissionSeeder` and `UserTableSeeder` (two demo
  accounts: `admin@demo.local` / `1234` with role 1, `manager@demo.local` /
  `12345678`). `Employee*Seeder`s are **not** called by `DatabaseSeeder`; they use
  factories that require Faker, which is a dev-only dependency and absent from
  the production image.
* `php artisan migrate --force` is the only migration path. There is no legacy
  data-migration route in this codebase.

## 7. Required environment

Rendered into `deploy/.env` from `.env.example`. The fleet overwrites the marked
keys. Template keys are copied verbatim unless overridden (`demo.env`,
`project.env.overrides`).

| Key | Source | Notes |
|---|---|---|
| `APP_NAME` | template | `HRM ERP` |
| `APP_ENV` / `APP_DEBUG` | template/compose | `production` / `false` (also pinned in compose) |
| `APP_URL` | fleet/template | `https://hrm.ciphercall.dev` (also feeds the `VITE_BACKEND_URL` build arg) |
| `APP_KEY` | **fleet-generated** | `base64:<32 bytes>`; the entrypoint still normalises other formats |
| `JWT_SECRET` | **fleet-generated** | plain hex string; the entrypoint derives one from `APP_KEY` if empty |
| `JWT_ALGO` | template | `HS256` |
| `LOG_CHANNEL` / `LOG_LEVEL` | template/compose | `stderr` / `warning` (json-file driver is capped) |
| `DB_CONNECTION` `DB_HOST` `DB_PORT` `DB_DATABASE` `DB_USERNAME` `DB_PASSWORD` | **fleet** | `mysql` / `fleet-mysql` / `3306` / `hrm` / `hrm` / secret |
| `CACHE_DRIVER` `SESSION_DRIVER` `QUEUE_CONNECTION` | template/compose | `file` / `file` / `sync` (§7 risk 2) |
| `MAIL_MAILER` | template/compose | `log` — mail is written to the container log, never sent |
| `CROSS_PROJECT_SYNC_ENABLED` | template | `false` — no outbound Sales/SCM sync |
| `INTEGRATION_DEVICE_SYNC_ENABLED` | template | `false` — no device-platform pushes |
| `INTEGRATION_ZKTECO_BASE_URL` | template | `https://attendance.ciphercall.dev` |
| `SALES_API_BASE_URL` / `SCM_API_BASE_URL` | template | `https://sales.ciphercall.dev` / `https://scm.ciphercall.dev` |
| `SALES_API_TOKEN` `SCM_API_TOKEN` `SALES_INTEGRATION_TOKEN` `INTEGRATION_SERVICE_TOKEN` | template | blank = integration calls fail closed |
| `INTEGRATION_PUBLIC_MASTER_DATA` | template | `true`: the read-only roster/pin endpoints the companion attendance app mirrors (demo data only). Set `false` to require the service token |
| `SMS_DRY_RUN` | template | `true` — bulk SMS is logged, not sent |
| `VITE_*` | template/compose | build args for the `web` image (inlined by Vite) |
| `RUN_MIGRATIONS` | template/compose | `false` — the fleet owns migrate/seed |
| `WEB_PORT` | fleet (`routes[0].upstreamPort`) | `8108`, published on `127.0.0.1` only |
| `FLEET_IMAGE_TAG` | fleet | image tag = git sha |

Compose additionally pins `APP_ENV=production`, `APP_DEBUG=false`,
`LOG_CHANNEL=stderr`, `MAIL_MAILER=log`, the `DB_*` connection block,
`CACHE_DRIVER`/`SESSION_DRIVER`/`QUEUE_CONNECTION`, the disabled-integration
switches and `RUN_MIGRATIONS=false`.

## 8. Known risks and open items

1. **`APP_KEY` format (mitigated).** The provisioner generates `APP_KEY` as
   `base64:` + 32 random bytes (`secrets.js::renderEnv`), which Laravel accepts
   directly. The image entrypoint still detects a non-`base64:`/non-32-byte key
   and derives a stable `base64:sha256(value)`, so a manual/legacy value cannot
   cause the "Unsupported cipher or incorrect key length" 500 either.
   `JWT_SECRET` is a plain 64-char hex secret; `tymon/jwt-auth` accepts any
   string for HS256. Artisan commands started with `docker compose exec` bypass
   the entrypoint and see the raw env (fine for `migrate` / `db:seed`).
2. **No database-backed sessions/cache/queue.** The schema has no `sessions`,
   `cache` or `jobs` table, so the template uses file drivers (backed by the
   shared `hrm-storage` volume) and `QUEUE_CONNECTION=sync`. Consequences:
   * there is **no `queue` service**; jobs such as
     `MirrorMobilePunchToZkteco` run inline (`dispatchAfterResponse` still
     returns the punch first, the job runs in the same FPM request), and the
     scheduled commands use `artisan` directly.
   * sessions survive container recreation via `hrm-storage`, but the SPA
     actually authenticates with JWT in `localStorage`, so session loss only
     affects the legacy Blade pages (which the SPA shadows anyway).
   * if you want `database` drivers later, add migrations for those three
     tables first and switch the env values.
3. **Blade pages are shadowed by the SPA.** `GET /`, `/login`, `/dashboard` and
   `/zkteco/*` are served by the React router. The Laravel Blade routes for the
   same paths stay in `routes/web.php` but are unreachable through nginx; the
   device protocol (`/iclock/*`), the Android download redirect
   (`/app/attendance/*`), `/searchByempSectorIdShiftId` and everything under
   `/api/*` are routed to PHP.
4. **Uploads live on a shared volume with no auth check.** Employee/company/
   notice images are written under `public/images/...` by PHP and served by
   nginx (`/images/`) without an authorization check, as before. The named
   volume `hrm-public-images` is mounted read-write in `api`/`scheduler` and
   read-only in `web`; it is seeded from the image on first use, then persists
   across teardown/wake. `hrm-storage` holds `storage/` (framework cache, compiled
   views, file sessions, `storage/app`).
5. **No `config:cache` / `route:cache`.** The app is configured through env vars
   at runtime, and `routes/api.php` registers closure routes (the `/api/health`
   probe is one) which `route:cache` refuses. `php.ini` runs OPcache with
   `validate_timestamps=0`: code is immutable inside the image; use
   `docker compose exec` for debugging, not bind mounts.
6. **Scheduler is started by default.** `routes/console.php` / `app/Console/Kernel`
   schedules `zkteco:prune-data` (daily, DB only) plus `hrm:sync-dealers`/
   `hrm:sync-vendors` only when `CROSS_PROJECT_SYNC_ENABLED=true`. With the
   template's `false` the scheduler only runs the retention prune; no
   `mysqldump` or other extra binary is needed. If a schedule later needs an
   external binary, disable the service or add the package.
7. **Demo accounts and credentials.** `database/seeders/UserTableSeeder.php`
   creates `admin@demo.local` (`1234`, role 1) and `manager@demo.local`
   (`12345678`). Change the passwords right after the first seed on any
   network-reachable deployment:
   ```bash
   docker compose ... -p hrm exec -T api php artisan tinker --execute="\
   \App\Models\User::where('email','admin@demo.local')->update(['password'=>bcrypt('CHANGE-ME-DEMO-ADMIN')]);"
   ```
8. **Pre-existing code issues noticed, not changed:**
   * `app/Http/Controllers/Api/CandidateController.php` has a hard-coded SMS
     gateway API key/sender ID and sends a text message on candidate status
     change.
   * `app/Http/Controllers/Api/LoanPaymentController.php:75` contains a leftover
     `dd('shamim')` debug call.
   * `app/Console/Kernel.php` schedules `hrm:sync-dealers`/`hrm:sync-vendors`
     against the Sales/SCM APIs — disabled by `CROSS_PROJECT_SYNC_ENABLED=false`.
   * `routes/web.php` still registers the legacy Blade routes that the SPA now
     shadows (§8 risk 3).
9. **Image GC.** `build.images` must list **both** `hrm/app` and `hrm/web`, and
   the janitor's image prefix set needs `hrm` so old tags of both are collected.
10. **Port and hostname collisions.** `8108` and `hrm.ciphercall.dev` must be
    unique in the fleet registry; the compose files carry no `name:` (the fleet
    passes `-p hrm`).

## 9. Demo data and safety

Seed data is synthetic: the seeded catalog tables (countries/divisions/
districts/upazilas), roles/permissions and two demo users. No production dump is
used; `deploy/.env` is rendered by the fleet and `.env`/`.env.*` files are
ignored by git and excluded from the Docker build context.

What is disabled by default in `.env.example`:

* **Mail** — `MAIL_MAILER=log`; messages go to the container log (stdout).
  `MAIL_FROM_ADDRESS=demo@example.invalid`.
* **Cross-project sync** — `CROSS_PROJECT_SYNC_ENABLED=false`; no calls to the
  Sales or SCM backends, no dealer/vendor mirror commands.
* **Device platform** — `INTEGRATION_DEVICE_SYNC_ENABLED=false`; employee
  approve/terminate does not post to `attendance.ciphercall.dev`. Tokens blank.
* **Bulk SMS** — `SMS_DRY_RUN=true`; the gateway is never called.
* **JWT auth** — tokens live in the browser's `localStorage`, no third-party
  identity provider.

## 10. Troubleshooting

| Symptom | Check |
|---|---|
| `up` fails with "network fleet-net not found" | `docker network create fleet-net` / start `fleet-db.compose.yml` |
| Container exits: `APP_KEY is required` | render `deploy/.env` (provisioner) or set `APP_KEY` manually |
| 500 on every page, log says "Unsupported cipher or incorrect key length" | same as above (entrypoint normalises it; check the log line about APP_KEY) |
| `/api/health` 502 from the fleet | `docker compose logs web api`; `web` must resolve `app:9000` on `fleet-net` |
| `/` returns the SPA but API calls 404 | the SPA was built without `VITE_BACKEND_URL`; rebuild `web` (the build arg defaults to `${APP_URL}`) |
| CORS error in the browser console | the SPA is calling a different origin than its own — rebuild `web` with `VITE_BACKEND_URL=${APP_URL}` (the template's `CORS_ALLOWED_ORIGINS` only lists dev origins) |
| Login 500, `SQLSTATE[42S02] sessions` | `SESSION_DRIVER` is set to `database` but the table does not exist — use `file` (§8 risk 2) |
| Login 500, `Base table or view not found: cache` | `CACHE_DRIVER=database` without the `cache` table — use `file` |
| 419 / CSRF or session weirdness on a Blade page | legacy Blade pages are shadowed by the SPA; use the SPA |
| Images 404 under `/images/...` | the `hrm-public-images` volume was created empty by an older stack; existing files were seeded into the image, check `docker compose run --rm api ls public/images` |
| Login redirects to `http://127.0.0.1:8108/...` | nginx `X-Forwarded-Host`/`-Proto` rewrite missing — check the `web` logs and the fleet proxy's headers |
| `/iclock/*` device calls time out | keep `fastcgi_buffering off` in the `/iclock/` location; confirm the device reaches the public hostname |
| Vite chunk 404 after a redeploy | `/assets/` is content-hashed and cached 30d; the SPA reloads on the new `app-version.json` — hard-refresh once |
| Disk usage climbing | image size (§3) and the uploads volume; `docker system df -v` |

## 11. Deployment record

- **Initial import.** The monorepo was generalized (no company branding or
  hostnames; neutral `HRM ERP` product name, `*@demo.local` seed accounts,
  `*.ciphercall.dev` integration hosts) and the fleet deploy layer was added
  with a single-origin nginx (SPA at `/`, Laravel at `/api/`). Images:
  `hrm/app:<tag>` and `hrm/web:<tag>`. Health: `/api/health`.
- First fleet enablement is recorded by the fleet operator (provision →
  migrate/seed → health `/api/health` 200 → login with the seeded admin on
  `https://hrm.ciphercall.dev/`).

## PCNS notifications (fleet)

PCNS runs **embedded** in this app: notifications are written to `pcns_notifications` / `pcns_events` in the app's own MySQL database (migration `2026_12_28_000001_create_pcns_embedded_tables`). There is no separate hub service or subdomain. The fleet entry `hrm` sets `PCNS_ENABLED=true`, `PCNS_SANDBOX=false`, `PCNS_APP_CODE=hrm_demo`, `PCNS_FRONTEND_ORIGIN=https://hrm.ciphercall.dev`, `VITE_PCNS_ENABLED=true`.

- Realtime is **not available** on HRM (Laravel 8 cannot install `laravel/reverb`): `/api/v1/pcns/context` returns `socket=false` and the SPA polls every 15 s foreground / 60 s hidden. `socket-token` stays functional (returns `socket:false` with null url/key) and `socket-authorize` answers 403.
- `VITE_PCNS_ENABLED` is a build-time flag (defaults to `true` in `deploy/Dockerfile` and the web build args) so the SPA uses the live inbox; set `false` to keep the demo inbox.
- After the first deploy/warm, run `php artisan migrate --force` (adds the embedded tables) and optionally `php artisan pcns:demo-seed` inside the api container to enable rules and seed a sample notification (`pcns:bootstrap`/`pcns:sync-registry`/`pcns:sync-catalog` are gone).
- The scheduler container runs `pcns:reminders` (every minute) and `pcns:scan` (hourly); there is no `pcns:dispatch`.
- Project runbook: backend `docs/PCNS_NOTIFICATION.md` and frontend `docs/PCNS_FRONTEND.md`.