# HRM ERP

HRM ERP is a human-resources management product: employees, attendance (with
ZKTeco / Hikvision device integration), leave, payroll, recruitment, KPIs and
reporting. This repository is the complete monorepo: the Laravel API, the React
single-page app, and the fleet deployment layer.

```
hrm/
├── backend/    Laravel 8.75 API on PHP 8.3 (composer, MySQL, JWT auth)
├── frontend/   React 18 + Vite 5 SPA (Redux Toolkit, Tailwind)
└── deploy/     Fleet deployment layer: Dockerfile, compose files, nginx, php, .env template
```

## Stack

| Layer | Technology |
|---|---|
| API | Laravel 8.75, PHP 8.3, `tymon/jwt-auth`, `spatie/laravel-permission`, `maatwebsite/excel`, `intervention/image` |
| Database | MySQL 8 (`utf8mb4`) — provided by the fleet as a shared `fleet-mysql` |
| Web | React 18, Vite 5, Redux Toolkit, React Router 6, Tailwind |
| Edge | nginx 1.27 serving the SPA at `/` and forwarding `/api/` + `/iclock/*` to PHP-FPM |
| Images | `hrm/app:<tag>` (PHP-FPM, used by `api` + `scheduler`), `hrm/web:<tag>` (nginx) |

## How the app is served

One hostname serves both the SPA and the API (single origin):

- `/` and every client-side route → the React SPA (`index.html` history fallback)
- `/api/*` → Laravel (e.g. `GET /api/health`, `POST /api/v1/a/login`)
- `/iclock/*` → ZKTeco ADMS device protocol (buffered off)
- `/images/*` → uploaded/seed images from `backend/public/images`

The SPA build inlines `VITE_BACKEND_URL=https://hrm.ciphercall.dev`, so its
axios calls go to `https://hrm.ciphercall.dev/api/...` — the same origin it is
served from. No CORS preflight is involved; `backend/config/cors.php` only
allows local dev origins.

API tokens are JWTs (`Authorization: Bearer …`), issued by `POST /api/v1/a/login`
and refreshed by `POST /api/v1/refresh`. The API is rate-limited per JWT subject.

## Local development

Requirements: PHP 8.3 with `pdo_mysql`, `gd`, `zip`, `intl`, `bcmath`, `exif`;
Composer 2; Node 20 (npm); a MySQL 8 instance.

### Backend

```bash
cd backend
composer install
cp .env.example .env            # or create backend/.env from the variables below
php artisan key:generate
php artisan jwt:secret
# point DB_HOST/DB_PORT/DB_DATABASE/DB_USERNAME/DB_PASSWORD at your MySQL
php artisan migrate --force
php artisan db:seed --force     # optional: demo catalog + admin@demo.local / manager@demo.local
php artisan serve --host=127.0.0.1 --port=8003
```

Minimum variables for local dev (`backend/.env`):

```env
APP_NAME="HRM ERP"
APP_ENV=local
APP_DEBUG=true
APP_URL=http://127.0.0.1:8003
APP_KEY=base64:...              # php artisan key:generate
JWT_SECRET=...                  # php artisan jwt:secret
LOG_CHANNEL=stack
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=hrm
DB_USERNAME=hrm
DB_PASSWORD=
CACHE_DRIVER=file
SESSION_DRIVER=file
QUEUE_CONNECTION=sync
MAIL_MAILER=log
```

### Frontend

```bash
cd frontend
npm ci
# frontend/.env  ->  VITE_BACKEND_URL=http://127.0.0.1:8003
npm run dev
```

`VITE_ATTENDANCE_API_URL` points at the optional companion attendance backend
(defaults to `https://attendance.ciphercall.dev`). When it is not reachable the
attendance features degrade gracefully; the rest of the app works.

Tests / formatting:

```bash
cd frontend
node --test tests/unit            # unit tests (plain node assert)
npm run format:check
```

## Fleet deployment

Production runs on the on-demand Docker fleet (gatekeeper + shared MySQL). The
deploy layer lives in [`deploy/`](deploy/README.md) and is self-contained:

- `deploy/docker-compose.yml` — `api` (php-fpm), `scheduler` (schedule:work),
  `web` (nginx, loopback `127.0.0.1:8108`). No database container.
- `deploy/docker-compose.fleet.yml` — image tags, `fleet.managed` / `fleet.slug`
  labels, CPU/memory/pid and log caps (merged by the provisioner).
- `deploy/.env.example` — the env template the provisioner renders to `deploy/.env`.
- `deploy/Dockerfile`, `deploy/nginx.conf`, `deploy/php.ini`, `deploy/php-fpm.conf`,
  `deploy/docker-entrypoint.sh` — the images and their runtime config.

See [`deploy/README.md`](deploy/README.md) for the build, run, health checks,
migrations/seed, required environment and known risks.

Quick local container run (needs the `fleet-net` network and a MySQL reachable
from it):

```bash
cd deploy
cp .env.example .env          # fill APP_KEY, JWT_SECRET, DB_PASSWORD (and DB_HOST)
docker compose -f docker-compose.yml -f docker-compose.fleet.yml \
  --env-file .env -p hrm up -d --build
curl -sS http://127.0.0.1:8108/api/health     # {"ok":true}
```

## Security and demo data

- Demo data only: there are no production dumps. The seeder creates
  `admin@demo.local` and `manager@demo.local`; rotate those credentials before
  exposing the app on any network.
- Integrations (Sales, SCM, ZKTeco device platform, bulk SMS) are disabled by
  default through `deploy/.env.example` (`CROSS_PROJECT_SYNC_ENABLED=false`,
  `INTEGRATION_DEVICE_SYNC_ENABLED=false`, `SMS_DRY_RUN=true`, blank tokens).
- Mail is written to the container log (`MAIL_MAILER=log`), never sent.
- Tokens/credentials are never committed; `deploy/.env` is gitignored and
  rendered by the fleet from its secret store.
