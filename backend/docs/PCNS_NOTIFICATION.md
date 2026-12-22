# PCNS notifications (HRM — generalized instance)

PCNS is the per-project notification hub. This monorepo's HRM app keeps its own isolated Hub
instance; the office copy (`pphl_erp`) runs the identical code with a different app code
(`hrm`). Here the default `PCNS_APP_CODE` is **`hrm_demo`**.

Business code writes an outbox row **inside its own database transaction**, a dispatcher signs and
POSTs the event to the Hub, the Hub fans it out into per-user inbox rows, and the SPA reads the inbox
through this backend's proxy. The browser never sees the Hub service secret.

- App code (prefix): `PCNS_APP_CODE` → default **`hrm_demo`**. Every `event_key` and `route_key` is
  prefixed with it (`hrm_demo.leave.submitted`, `hrm_demo.leave.view`). Permissions are **not**
  prefixed (`leave.submitted.notify`, `notification.manage`).
- Backend routes: `/api/v1/pcns/*` (inside the `jwt.verify` api/v1 group).
- Frontend: `frontend/docs/PCNS_FRONTEND.md`.

## Files

| Path | Purpose |
|---|---|
| `config/pcns.php` | `enabled`, `sandbox`, `app`, `url`, `key`, `secret`, `reverb_*`, `origin`, `allow_http`, windows, `dispatch_after_commit`, `bulk_emit_limit` |
| `app/Pcns/Client.php` | Signed service calls, user context token minting (`sub`/`app`/`company_refs`/`aud`), socket authorize, inbox proxy |
| `app/Pcns/Access.php` | Active user, RBAC `allows()`, `companies()`, `canView()`, rule recipient `resolve()`, lookup lists, Hub catalog |
| `app/Pcns/Events.php` | Event catalog (6 events), record loaders, placeholder values, detectors `scan()`, reminder candidates, disabled default rules |
| `app/Pcns/Outbox.php` | Transactional `emit()`, template render, `dispatchOne()` lease/retry/backoff/quarantine/pause |
| `app/Pcns/Controller.php` | `context`, `socket-token`, `socket-authorize`, `inbox*`, `rules*` CRUD + `preview` |
| `routes/pcns.php` | Mounted from `routes/api.php` (prefix `pcns`, `/api/v1/pcns`) |
| `routes/pcns-console.php` | Required from `routes/console.php`: `pcns:dispatch`, `pcns:reminders`, `pcns:scan`, `pcns:sync-registry`, `pcns:sync-catalog`, `pcns:bootstrap`, `pcns:demo-seed` |
| `database/migrations/2026_12_21_120000_create_pcns_tables.php` | `pcns_*` tables (MySQL `json`), idempotent permission seed, disabled default rules (bn+en) |
| `app/Console/Kernel.php` | Schedule (kept `zkteco:prune-data`, `hrm:sync-dealers`, `hrm:sync-vendors`) |
| `tests/Feature/PcnsTest.php` | Hermetic SQLite suite (rollback/dedupe/reminders, rules preview/version/permissions, retry byte-signature, inbox identity proxy, sync, sandbox/disabled, detectors, hooks, after-commit dispatch) |

## Event catalog

| event_key | Hook (code) | record_type | Link (`route_key` → url) | Permission | Approver permission | Reminders |
|---|---|---|---|---|---|---|
| `hrm_demo.leave.submitted` | `Api\LeaveController@store` (leave row + outbox in one `DB::transaction`) | `leave` | `hrm_demo.leave.view` → `/leave-details/{id}` | `leave.submitted.notify` | `leave.approved.notify` | yes |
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
  `{id: "default", name: "Default"}` entry; records without a company use `company_ref: "default"`, and
  `Access::catalogCompanies()` registers `default` plus each real company with the Hub. If a
  `sectors.companyId` column is ever added, the office scope narrows to `user_manages_sectors`.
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
Enable them in `/notifications/rules` once the Hub is provisioned.

## Environment

```dotenv
PCNS_ENABLED=false            # true to emit/dispatch and proxy the inbox live
PCNS_SANDBOX=true             # true writes outbox rows as status=sandbox and never calls the Hub
PCNS_APP_CODE=hrm_demo        # hrm in the office instance
PCNS_URL=http://127.0.0.1:8011
PCNS_KEY_ID=<uuid>
PCNS_SECRET=<64 hex>
PCNS_FRONTEND_ORIGIN=http://127.0.0.1:5173
PCNS_REVERB_URL=              # browser-facing ws://127.0.0.1:8091 or wss://pcns-<slug>.ciphercall.dev
PCNS_REVERB_KEY=              # hub REVERB_APP_KEY (public)
PCNS_ALLOW_HTTP=false         # true only for private/internal http URLs
PCNS_DISPATCH_AFTER_COMMIT=true
PCNS_DOCUMENT_WINDOW_DAYS=30
PCNS_PROBATION_WINDOW_DAYS=30
PCNS_BULK_EMIT_LIMIT=200
```

Frontend build flag: `VITE_PCNS_ENABLED=false` (demo inbox when not `true`).

## Commands and scheduler

| Command | What it does |
|---|---|
| `pcns:dispatch [--limit=100] [--resume] [--force]` | Leases outbox rows and POSTs signed events; `--resume` clears the paused flag set by a 401/403 |
| `pcns:reminders` | Re-emits `hrm_demo.leave.submitted` for pending leaves when a rule has `reminder_minutes` |
| `pcns:scan` | Runs the two detectors |
| `pcns:sync-registry` | PUT schema (3 routes, 6 event types) — skipped in sandbox |
| `pcns:sync-catalog` | PUT users (chunked 500) + companies — skipped when disabled/sandbox |
| `pcns:bootstrap [--demo]` | registry + catalog sync, optional demo event |
| `pcns:demo-seed` | Enables one default rule and queues a demo event (pending leave, else an employee probation demo) |

Laravel 8.75 has **no** `everyFiveSeconds()`, so `app/Console/Kernel.php` schedules `pcns:dispatch`
and `pcns:reminders` **every minute** (`withoutOverlapping`), `pcns:sync-catalog` and `pcns:scan`
hourly. To keep notifications prompt, `Outbox::emit()` also attempts **one immediate delivery after the
business transaction commits** (`DB::afterCommit`, never inside the transaction, never for sandbox).
A failed immediate attempt stays in the outbox for the scheduler.

Retry/backoff: 30/120/300/900/3600 s (+jitter), byte-identical payload and `Idempotency-Key` =
`event_uuid` on every attempt; 400/409/413/422 or 10 attempts → `quarantined`; 401/403 → dispatch
paused (`cache pcns-paused`) until `pcns:dispatch --resume`.

## API surface (`/api/v1/pcns`)

`GET context`, `GET socket-token`, `POST socket-authorize`, `GET inbox`, `GET inbox/unread-count`,
`PATCH inbox/{id}/read`, `POST inbox/read-all`, `GET inbox/resolve`, `GET rules`, `POST rules`,
`PATCH rules/{id}`, `POST rules/{id}/preview`. Errors use the existing `App\Support\ApiError` envelope.

## Verification

```bash
# Docker (PHP is not on the host PATH). The lock file predates PHP 8.3, so ignore the php platform req:
docker run --rm -e COMPOSER_PROCESS_TIMEOUT=0 \
  -v <REPO>/backend:/app -w /app universal-docker-world/php:8.3 \
  composer install --no-interaction --prefer-dist --no-progress --no-scripts --ignore-platform-req=php

docker run --rm -e APP_KEY=base64:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA= \
  -v <REPO>/backend:/app -w /app universal-docker-world/php:8.3 \
  ./vendor/bin/phpunit --filter PcnsTest
```

The suite builds only the tables it needs in in-memory SQLite and runs the real pcns migration, so it
needs no MySQL and no `RefreshDatabase` (the repo's other feature tests expect the real database).

Manual smoke (sandbox):

1. `php artisan migrate` → permissions + 6 disabled rules exist.
2. `PCNS_ENABLED=true PCNS_SANDBOX=true`: submit a leave → one `pcns_outbox` row with `status=sandbox`
   and no HTTP call; roll the leave insert back → no outbox row.
3. `pcns:demo-seed` → notification queued.
4. With a provisioned Hub: `pcns:bootstrap`, enable a rule, approve a leave → inbox row in the SPA.

## Notes and limitations

- `pcns` rules cannot be created without a company by non-super-admins (canonical behaviour), and the
  seeded global rules are visible to super-admins only.
- The bulk payroll approval (`POST /api/v1/approve-payroll`) emits one event per approved payroll row,
  capped at `PCNS_BULK_EMIT_LIMIT` (default 200) with a warning log when truncated. The single-row
  `POST /api/v1/pay/status/update/{id}` hook is unaffected.
- The `declined` and `rejected` leave statuses both map to `hrm_demo.leave.rejected`.
- SMS sending and device sync outboxes were not touched.
