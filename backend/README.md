<p align="center">HRM ERP — Laravel backend</p>

## About Project

HRM ERP (human resources management) API: employees, attendance, payroll,
leave, recruitment, KPIs and ZKTeco/Hikvision attendance-device integration.

## Software & Frameworks Used
- Backend: PHP,Laravel Framework, MySQL 
- Frontend: ReactJs,HTML, CSS,Bootstrap

## Maintainer

Build and deployment instructions live in `deploy/` at the repository root.

## Mobile attendance integration

Backend now exposes JWT-protected mobile APIs for the Android app `employee_attendance`:

- face registration sync (`face_registration_android`)
- check-in/check-out attendance request sync (`new_attendance_requests`)
- requested attendance list for mobile UI
- attendance device registry and approval flow (`new_attendance_devices`)
- ZKTeco registration APIs that use `employees.id` as the canonical device PIN

HRM is the primary mobile receiver: the Android punch lands in `new_attendance_requests`, a future stamp is
clamped to server time and flagged instead of refused, and the day is mirrored to the ZKTeco backend.

- inbound mirror: `POST /api/v1/integration/mobile-attendance-day` (plain cross-domain route, no auth
  guard and no service token) span-merges one employee-day (earliest in / latest out) into
  `new_attendance_requests`; a mirrored mobile day is `deviceType=android`, or `mixed` when the row already
  carried a machine type — never `zkteco`
- outbound mirror: `App\Jobs\MirrorMobilePunchToZkteco` dispatched after the response of every `self_punch`
  store, so a slow or unreachable ZKTeco cannot delay or fail the punch, plus the
  `php artisan mobile-attendance:mirror-zkteco` sweep (every 15 minutes, `--days=7`, `--dry-run`)

Source-of-truth docs:

- `docs/MOBILE_ANDROID_ATTENDANCE.md` for Android attendance and shared workflow contracts
- `docs/ZKTECO_ACCESS_CONTROL.md` for ZKTeco machine protocol, polling, parsing, and durability rules
- `docs/AUTH_AND_RATE_LIMITS.md` for JWT refresh, TrustProxies, and API rate-limit keys (429 / forced logout fixes)
- `docs/SMS_SENDING.md` for the bulk SMS feature, dealer/vendor mirrors, sync commands, and gateway rules
- `docs/PCNS_NOTIFICATION.md` for PCNS notifications (event catalog, hooks, permissions, commands)

## PCNS notifications

PCNS is **embedded** in this backend: notifications live in the local `pcns_notifications` /
`pcns_events` tables. This app's code is `PCNS_APP_CODE=hrm_demo` (the office copy uses `hrm`); every
`event_key` / `route_key` is prefixed with it, e.g. `hrm_demo.leave.submitted` and `hrm_demo.leave.view`.
Permissions are unprefixed (`leave.submitted.notify`, `notification.manage`).

- Tables + seed: `database/migrations/2026_12_21_120000_create_pcns_tables.php` (`pcns_*`, `notification.manage`,
  one `<module>.<action>.notify` per event, six **disabled** bn+en default rules) and
  `2026_12_28_000001_create_pcns_embedded_tables.php` (`pcns_notifications`, `pcns_events`)
- Code: `app/Pcns/{Access,Events,Outbox,Controller}.php`, routes `routes/pcns.php` (inside the
  `jwt.verify` api/v1 group → `/api/v1/pcns/*`) and console commands in `routes/pcns-console.php`
- Hooks (emit inside the business transaction): `Api\LeaveController@store`,
  `Services\NewLeave\LeaveStatusService::changeStatus`, `Api\PayrollController@statusUpdate` and
  `@updatePayrollsStatus`; detectors in `Events::scan()` for `new_employee_documents.expiryDate` and
  `employee_facilities.jDate` + `probationPeriod`
- Schedule: `pcns:reminders` every minute and `pcns:scan` hourly (no dispatch/sync commands; the
  frontend polls — Laravel 8 has no `laravel/reverb`)
- Env: `PCNS_*` (see `.env.example`); frontend switch `VITE_PCNS_ENABLED`
- Verification: `./vendor/bin/phpunit --filter PcnsTest` (hermetic in-memory SQLite, no MySQL needed)

## SMS sending

Bulk SMS can be sent to dealers, vendors and employees from the frontend page **Settings → SMS Sending** (`/sms-send`). Recipients come from two read-only mirrors refreshed by scheduled commands:

- `hrm:sync-dealers` → pulls `GET /api/public/dealers` from the Sales project into `sms_dealers`
- `hrm:sync-vendors` → pulls `GET /api/v2/public/vendors` from the SCM project into `sms_vendors`

Every attempt is logged in `sms_messages`. Gateway credentials stay in the `sms` table (Settings → SMS). `SMS_DRY_RUN` defaults to `true`, so messages are logged but not delivered until it is turned off. API: `/api/v1/sms-send` (see `docs/SMS_SENDING.md`).

## Auth and rate limits (summary)

- Authenticated `/api/*` traffic is limited to **180/min keyed by JWT `sub`** (Bearer), not a shared IP alone.
- Login uses a dedicated **30/min per IP** limiter.
- `POST /api/v1/refresh` is reachable with an expired access token (within refresh TTL).
- Production should set `JWT_TTL` / `JWT_REFRESH_TTL` explicitly; prefer `CACHE_DRIVER=redis` when available.

## Attendance device rules

The attendance stack now uses one canonical employee identity across Android, backend workflow, and ZKTeco:

- `employees.id` is the authoritative employee ID for all new integrations
- `face_registration_android.zktecoPin` is backfilled and maintained as `employees.id`
- ZKTeco user registration from the web app sends `employees.id` as the device `pin`
- Android devices are registered into `new_attendance_devices` with a persistent app-side device identifier
- both Android devices and ZKTeco terminals appear in the same approval list through `GET /api/v1/attendance-devices`
- approving, terminating, or deleting an employee posts one event to the device platform
  (`POST /api/v1/integration/employee-device-sync`) which adds/removes that employee on every ZKTeco/Hikvision
  terminal. The status-update response carries a `device_sync` block (per-device updated/pending + reason) that
  the SPA toasts; failed deliveries are kept in `employee_device_sync_events` and resent by
  `php artisan hrm:retry-device-sync-events`. See [`docs/EMPLOYEE_DEVICE_SYNC.md`](docs/EMPLOYEE_DEVICE_SYNC.md).

## Verification notes

Validated locally on March 8, 2026:

- canonical startup script boots backend on `http://127.0.0.1:8080`
- ZKTeco public APIs respond from `/api/zkteco/*`
- protected attendance device APIs respond from `/api/v1/attendance-devices*`
- face registration API now reports canonical `zktecoPin = employees.id` for existing rows after migration backfill
- ZKTeco dashboard summary, access-events, and device-status APIs read parsed tables instead of reparsing raw traffic on page load
- default raw-log pagination is now lightweight and returns previews instead of full per-row payload blobs

## ZKTeco documentation note

The authoritative ZKTeco backend architecture is documented in `docs/ZKTECO_ACCESS_CONTROL.md`.

Keep the README as a summary only. Any behavioral change to the machine integration must update that doc.

### Existing environments

After deploying these changes on a database that already has historical raw logs:

1. run migrations
2. run the parsed analytics backfill command

Recommended commands:

- `php artisan migrate`
- `php artisan zkteco:backfill-analytics`
- `php artisan mobile-attendance:mirror-zkteco` (re-send mobile punches the ZKTeco backend missed; the
  sweep needs `INTEGRATION_ZKTECO_BASE_URL` and `INTEGRATION_SERVICE_TOKEN`, while the per-punch job needs
  only the base URL and sends the token when it is configured)

### Automatic transaction snapshot throttling

If a device stops sending realtime `rtlog`, the backend queues transaction snapshot queries using the defaults documented in `docs/ZKTECO_ACCESS_CONTROL.md`.

### Raw log browsing behavior

The dashboard raw-log tab is intentionally treated as an audit view, not an analytics source.

- the paginated `GET /api/zkteco/raw-logs` response now ships only lightweight metadata plus a short body preview by default
- this keeps the dashboard responsive even when stored device payloads are large
- full payload expansion is opt-in via `include_payload=1`
- heavy forensics can also use `GET /api/zkteco/raw-logs-list`

### ZKTeco retention maintenance

Stored machine audit logs and parsed access-event history are now pruned by policy instead of growing forever.

Default retention:

- `zkteco_raw_logs`: 30 days
- `zkteco_access_events`: 180 days

Manual command:

- `php artisan zkteco:prune-data`

Scheduler:

- enabled by `ZKTECO_PRUNE_ENABLED=true`
- runs daily at `ZKTECO_PRUNE_SCHEDULE` and defaults to `03:15`

### Automatic user snapshot polling

Periodic `DATA QUERY tablename=user` polling is now disabled by default. The backend still requests a fresh user snapshot when a user registration or delete command needs reconciliation, but it no longer asks the device for full user-table uploads on every heartbeat unless `ZKTECO_AUTO_QUEUE_USER_QUERIES=true` is set intentionally.

<br/>


