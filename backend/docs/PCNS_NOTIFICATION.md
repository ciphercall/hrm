# PCNS notifications (HRM — embedded, generalized instance)

PCNS runs **embedded inside the HRM Laravel backend** — there is no separate Hub service, HTTP
client, subdomain or database. Notifications are materialised directly into `pcns_notifications`
in the HRM database inside the emitting business transaction. The office copy (`pphl_erp`) runs
the identical code with a different app code (`hrm`). Here the default `PCNS_APP_CODE` is
**`hrm_demo`**.

Laravel 8.75 cannot install `laravel/reverb`, so realtime is **polling-only** (`context.socket=false`;
the SPA polls every 15 s while the tab is in the foreground and every 60 s while hidden).

- App code (prefix): `PCNS_APP_CODE` → default **`hrm_demo`**. Every `event_key` and `route_key` is
  prefixed with it (`hrm_demo.leave.submitted`, `hrm_demo.leave.view`). Permissions are **not**
  prefixed (`leave.submitted.notify`, `notification.manage`).
- Backend routes: `/api/v1/pcns/*` (inside the `jwt.verify` api/v1 group).
- Frontend: `frontend/docs/PCNS_FRONTEND.md`.

## Files

| Path | Purpose |
|---|---|
| `config/pcns.php` | `enabled`, `sandbox`, `app`, `origin`, detector windows, `bulk_emit_limit` |
| `app/Pcns/Access.php` | Active user, RBAC `allows()`, `companies()`, `canView()`, rule recipient `resolve()`, lookup lists |
| `app/Pcns/Events.php` | Event catalog (6 events), record loaders, placeholder values, detectors `scan()`, reminder candidates, disabled default rules |
| `app/Pcns/Outbox.php` | Transactional `emit()` materialises `pcns_notifications` rows + one `pcns_events` audit row per rule match; template rendering |
| `app/Pcns/Controller.php` | `/api/v1/pcns/*`: `context`, `socket-token`, `socket-authorize` (disabled), local-DB inbox (list/unread-count/read/read-all/resolve), rules CRUD + `preview` |
| `routes/pcns.php` | Mounted from `routes/api.php` (prefix `pcns`, `/api/v1/pcns`) |
| `routes/pcns-console.php` | Required from `routes/console.php`: `pcns:reminders`, `pcns:scan`, `pcns:demo-seed` |
| `database/migrations/2026_12_21_120000_create_pcns_tables.php` | `pcns_rules*`, `pcns_dedupe` (MySQL `json`), idempotent permission seed, disabled default rules (bn+en) |
| `database/migrations/2026_12_28_000001_create_pcns_embedded_tables.php` | `pcns_notifications` (per-recipient inbox rows) + `pcns_events` (one audit row per emitted rule match) |
| `app/Console/Kernel.php` | Schedule (kept `zkteco:prune-data`, `hrm:sync-dealers`, `hrm:sync-vendors`; PCNS: `pcns:reminders` + `pcns:scan`) |
| `tests/Feature/PcnsTest.php` | Hermetic SQLite suite asserting directly on `pcns_notifications` / `pcns_events` (rollback/dedupe/reminders, rules preview/version/permissions, inbox filters/read state/cursor, isolation, resolve, context/socket flags, sandbox/disabled, detectors, hooks, demo seed) |

## Storage (embedded tables)

- `pcns_notifications` — one row per resolved recipient per emitted rule match: `user_id`,
  `event_key`, `schema_version`, `record_type`, `record_id` (string), `company_ref`, `title`/`body`
  (MySQL `json` holding the localized `{bn, en}` map), `priority`, `mandatory`, `read_at`,
  `actor_ref`, timestamps. Indexed for the inbox query (`user_id` + `read_at` + `created_at`,
  `user_id` + `created_at` + `id`), `event_key` and `(record_type, record_id)`.
- `pcns_events` — one audit row per emitted rule match: `event_key`, `schema_version`,
  `record_type`, `record_id`, `company_ref`, `actor_ref`, `recipient_count`, `status`
  (`delivered`, or `sandbox` when `PCNS_SANDBOX=true` and nothing was materialised), `occurred_at`,
  `created_at`.
- `pcns_dedupe` (from the 2026_12_21 migration) keeps the `rule:record:window` dedupe keys; the
  queue table created by that older migration is no longer written or read.

`Outbox::emit()` still runs **inside the caller's transaction** (`LogicException` when
`DB::transactionLevel() === 0`): rolling the business row back also rolls the notifications and the
audit row back. Duplicate emits dedupe on `rule:record:window` (optionally customised with
`dedupe_suffix`), reminders use the reminder window and honour `cooldown`, and escalation switches
to the event's `escalate_event` with `critical` priority when configured.

## Event catalog

| event_key | Hook (code) | record_type | Link (`route_key` → url) | Permission | Approver permission | Reminders |
|---|---|---|---|---|---|---|
| `hrm_demo.leave.submitted` | `Api\LeaveController@store` (leave row + emit in one `DB::transaction`) | `leave` | `hrm_demo.leave.view` → `/leave-details/{id}` | `leave.submitted.notify` | `leave.approved.notify` | yes |
| `hrm_demo.leave.approved` | `Services\NewLeave\LeaveStatusService::changeStatus()` approved branch (already inside the status transaction) | `leave` | `hrm_demo.leave.view` → `/leave-details/{id}` | `leave.approved.notify` | `leave.submitted.notify` | no |
| `hrm_demo.leave.rejected` | `LeaveStatusService::changeStatus()` — `declined` **or** `rejected` | `leave` | `hrm_demo.leave.view` → `/leave-details/{id}` | `leave.rejected.notify` | `leave.approved.notify` | no |
| `hrm_demo.employee.document_expiring` | `Events::scan()` detector (`new_employee_documents.expiryDate`) | `employee` | `hrm_demo.employee.view` → `/employee-details/{id}` | `employee.document_expiring.notify` | same | no |
| `hrm_demo.payroll.approved` | `Api\PayrollController@statusUpdate` (`approved`) and `@updatePayrollsStatus` (bulk `approved`) | `payroll` | `hrm_demo.payroll.view` → `/payroll-details/{id}` | `payroll.approved.notify` | same | no |
| `hrm_demo.probation.ending` | `Events::scan()` detector (`employee_facilities.jDate` + `probationPeriod`) | `employee` | `hrm_demo.employee.view` → `/employee-details/{id}` | `probation.ending.notify` | same | no |

Placeholders per event are declared in `Events::all()` and enforced by the rule editor (`Controller::save`
rejects anything outside the allowlist). Records carry employee name/code, company and sector resolved
from `employee_facilities` (HRM has no company column on `leaves` / `payrolls`).

### Deep-link targets

- `/leave-details/{id}` → `pages/leave/LeaveDetails.jsx` (`GET /api/v1/leaves/{id}`) — `leaves.id`.
- `/employee-details/{id}` → `pages/employees/EmployeeDetails.jsx` (`GET /api/v1/employees/{id}`) — `employees.id`.
- `/payroll-details/{id}` → `pages/payroll/PayrollDetails.jsx` (`GET /api/v1/payroll/{id}`) — `payrolls.id`.

`GET /api/v1/pcns/inbox/resolve` re-checks the route key, the record and `Access::canView`, then builds
the path from `Events::routes()[$route_key]['url_pattern']` (`{id}` replaced by the record id) and only
accepts a single-slash path (`#^/[a-zA-Z0-9_-]+(?:/[a-zA-Z0-9_-]+)*$#D`).

### Detector data sources

- **Employee documents**: `new_employee_documents` (migration `2025_12_27_140501`) has `expiryDate`.
  `Events::scan()` emits for rows expiring within `PCNS_DOCUMENT_WINDOW_DAYS` (default 30) — including
  already-expired ones — deduped per document + expiry date (`expiry:{docId}:{date}`).
- **Probation**: there is **no** probation end-date column in HRM. The end date is derived as
  `employee_facilities.jDate` + `probationPeriod` **months** (whatever leading integer the free-text
  field holds, e.g. `6` or `6 months`); rows without both values are skipped, as are terminated
  employees and inactive facilities. Window: `PCNS_PROBATION_WINDOW_DAYS` (default 30), deduped per
  employee + probation end date (`probation:{date}`).
- Neither detector has rule condition fields (the window is configuration, not a per-rule threshold).

## Permissions

Seeded idempotently by the migration (no role grants):

- `notification.manage` — rule editor, never bypassed for `isAdmin` (only `isSuperAdmin` or an explicit
  role grant passes).
- `leave.submitted.notify`, `leave.approved.notify`, `leave.rejected.notify`,
  `employee.document_expiring.notify`, `payroll.approved.notify`, `probation.ending.notify`.

They appear automatically in the existing Permissions (`/api/v1/get_permissions`) and Roles screens, so
they can be granted to any role there.

## Access model (HRM specifics)

- **Active user**: `status == 1` && `isBanned != 1` && `deleted_at` null.
- **`isSuperAdmin` / `isAdmin`** bypass module permissions (except `notification.manage`).
- **Companies**: `companies` is the site profile and `sectors` has **no** `companyId`, so company scope
  is not derivable. `Access::companies()` therefore returns every active company plus the synthetic
  `{id: "default", name: "Default"}` entry; records without a company use `company_ref: "default"`.
  If a `sectors.companyId` column is ever added, the office scope narrows to `user_manages_sectors`.
- **`canView`** re-checks the event permissions for the route on every resolve/preview and then the
  record's company scope. Recipients are filtered through `canView`, so a recipient needs one of the
  route's `*.notify` permissions (or admin/super-admin) to actually receive a notification.
- **Recipient kinds**: `role`, `user`, `requester` (`crBy`), `approver` (admins + holders of the event's
  `approver_permission`), and `supervisor` (HRM extension for `leave.submitted`: active
  `attendance_supervisor_assignments.leaderEmployeeId` for the employee, matched to `users.employeeId`).
  The seeded `leave.submitted` rule targets `supervisor` + `approver`; the other rules target
  `requester` (decisions/payroll) or `approver` (detectors).
- **Sector scope**: when a rule sets `sector_id`, only users managing that sector
  (`user_manages_sectors.sectorId`) receive it. HRM sectors are global, so no company join is applied.

## Default rules

Seeded for every event, **all disabled**, with Bangla + English templates and the recipients above.
Enable them in `/notifications/rules`, then they materialise notifications on the next emit.

## Environment

```dotenv
PCNS_ENABLED=false            # true to emit notifications and serve the live inbox
PCNS_SANDBOX=true             # true writes only pcns_events (status=sandbox), no inbox rows
PCNS_APP_CODE=hrm_demo        # hrm in the office instance
PCNS_FRONTEND_ORIGIN=http://127.0.0.1:5173
PCNS_DOCUMENT_WINDOW_DAYS=30
PCNS_PROBATION_WINDOW_DAYS=30
PCNS_BULK_EMIT_LIMIT=200
```

Frontend build flag: `VITE_PCNS_ENABLED=false` (demo inbox when not `true`).

## Commands and scheduler

| Command | What it does |
|---|---|
| `pcns:reminders` | Re-emits `hrm_demo.leave.submitted` for pending leaves when a rule has `reminder_minutes` |
| `pcns:scan` | Runs the two detectors (documents expiring, probation ending) |
| `pcns:demo-seed` | Enables one default rule and emits a demo notification (pending leave, else an employee probation demo) |

`app/Console/Kernel.php` schedules `pcns:reminders` **every minute** and `pcns:scan` **hourly**
(both `withoutOverlapping`). Notifications are written when `Outbox::emit()` runs, so there is no
dispatcher step and no registry/catalog sync.

## API surface (`/api/v1/pcns`)

`GET context`, `GET socket-token`, `POST socket-authorize`, `GET inbox`, `GET inbox/unread-count`,
`PATCH inbox/{id}/read`, `POST inbox/read-all`, `GET inbox/resolve`, `GET rules`, `POST rules`,
`PATCH rules/{id}`, `POST rules/{id}/preview`. Errors use the existing `App\Support\ApiError` envelope.

- Inbox reads hit `pcns_notifications` directly, scoped to the authenticated user and the companies
  `Access::companies()` returns (`user_id`, `read_at`, `priority`, `after_id`, `limit`, `cursor`
  filters; `user_id` is prohibited; an out-of-scope `company` is `403`). Ordering is
  `created_at DESC, id DESC` via cursor pagination (`next_cursor`).
- `PATCH inbox/{id}/read` marks one row read (404 when it is not the caller's row; reading twice is a
  no-op success). `POST inbox/read-all` marks the unread snapshot `id <= through_id` read and returns
  `{updated, through_id}`.
- Inbox rows are presented with `id`, `user_id`, `event_key`, `schema_version`, `record_type`,
  `record_id` (string), `company_ref`, decoded `title`/`body` `{bn, en}`, `priority`, `mandatory`,
  `read_at`, `unread`, `route_key` (from the catalog) and `created_at`.
- Realtime is disabled (Laravel 8, no `laravel/reverb`): `context.socket=false`, `socket-token`
  answers `socket:false` with null `token`/`key_id`/`url`/`key` and `channel: private-user.{id}`,
  `socket-authorize` validates its input and then returns `403 Realtime notifications are not enabled.`
- Rules list returns `outbox: []` and `paused: false` (no dispatcher state any more).

## Verification

```bash
# Docker (PHP is not on the host PATH). The lock file predates PHP 8.3, so ignore the php platform req:
docker run --rm -e COMPOSER_PROCESS_TIMEOUT=0 \
  -v <REPO>/backend:/app -w /app universal-docker-world/php:8.3 \
  composer install --no-interaction --prefer-dist --no-progress --no-scripts --ignore-platform-req=php

# A fresh clone has no .env, so pass an APP_KEY explicitly (phpunit.xml does not set one):
docker run --rm -e APP_KEY=base64:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA= \
  -v <REPO>/backend:/app -w /app universal-docker-world/php:8.3 \
  ./vendor/bin/phpunit --filter PcnsTest
```

The suite builds only the tables it needs in in-memory SQLite, runs the real pcns migrations
(`2026_12_21_120000`, then `2026_12_28_000001`) and asserts directly on `pcns_notifications` /
`pcns_events` — no MySQL, no `RefreshDatabase` and no HTTP fakes (the repo's other feature tests
expect the real database).

## Local run

1. In `backend/.env`: `PCNS_ENABLED=true`, `PCNS_SANDBOX=false`, `PCNS_APP_CODE=hrm_demo`.
2. `php artisan migrate` → permissions, 6 disabled rules, `pcns_notifications` + `pcns_events`.
3. `php artisan pcns:demo-seed` → one inbox row for the admin user (sample notification).
4. `php artisan schedule:work` → reminders every minute, detector scan hourly.
5. SPA: `VITE_PCNS_ENABLED=true`, open the bell — the provider polls every 15 s (60 s when hidden)
   and refreshes the inbox; `socket` stays `false`.

Manual smoke (sandbox): with `PCNS_ENABLED=true PCNS_SANDBOX=true`, submit a leave → one `pcns_events`
row with `status=sandbox` and no inbox row; roll the leave insert back → no event row either.

## Notes and limitations

- `pcns` rules cannot be created without a company by non-super-admins (canonical behaviour), and the
  seeded global rules are visible to super-admins only.
- The bulk payroll approval (`POST /api/v1/approve-payroll`) emits one event per approved payroll row,
  capped at `PCNS_BULK_EMIT_LIMIT` (default 200) with a warning log when truncated. The single-row
  `POST /api/v1/pay/status/update/{id}` hook is unaffected.
- The `declined` and `rejected` leave statuses both map to `hrm_demo.leave.rejected`.
- Realtime delivery (WebSocket) is intentionally absent on Laravel 8; the frontend polls.
- SMS sending and device sync outboxes were not touched.
