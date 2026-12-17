# Attendance history report API (HRM backend)

Read-only endpoint behind the SPA page **Attendance history** (`/attendance-history-report`).

```
GET /api/v1/attendance-history-report
```

Auth: the standard `jwt.verify` group — send `Authorization: Bearer <login token>` like any other
admin API.

## What it answers

For **one employee or a selected group of employees**, over a **date range**, in one response:

| Block | Source | Notes |
| --- | --- | --- |
| `employees[].dailyRows[]` | ZKTeco team-attendance BFF overlay (server-to-server), falling back to `TeamAttendanceDetailsService` | Check-ins/check-outs, working and late minutes, device, and the captured **location** (`lat`, `lng`, `address`) plus its `source`. Rows pass the shared checkout policy (2-minute rule) before `dayStatus`, absences and summary are derived |
| `leaves[]` | `leaves` + `leave_types` | Type, span, days inside the range, status, reason, who applied/approved |
| `manualEdits[]` | `new_attendance_requests` + `new_attendance_details` | Admin manual-edit trail — see the limitation below |
| `absences[]` | derived from the merged daily rows | Explicit absent days plus (optionally) in-range days with no punch, no leave and no holiday |
| `holidays[]` | `holidays` (approved) | Used to keep holiday days out of the absence list |
| `summary` | aggregated | Present/absent/leave/late day counts, manual-edit and leave-record counts |

Punches are **not** re-derived here. With a bearer token the service first asks the ZKTeco BFF
(`TeamAttendanceOverlayClient` → `GET /api/v1/team-attendance-details` with the page's explicit
`employee_ids`, `include_placeholders=0`) so terminal punches that never mirrored into HRM appear
before `dayStatus`, absences and summary are derived; its employees carry the BFF's recomputed
summary using the same non-working rules as HRM. On any overlay failure (or no token) the report
falls back to `TeamAttendanceDetailsService::build()` exactly as before. Day-level device fields on
older BFF payloads are normalized into `inDeviceType`/`outDeviceType` so device meta renders.
Whichever source resolved, the employees are then run through the shared
`AttendancePunchPolicyService` (checkout filtering, device matches, summary breakdown — see
**Checkout filtering (shared punch policy)** below) before identities, `dayStatus`, absences and
summary are derived. This overlay runs synchronously on the request path — no queue worker or
`.env` change is needed on Plesk.

## Query parameters

| Parameter | Type | Notes |
| --- | --- | --- |
| `start_date` | date, required | |
| `end_date` | date, required | `after_or_equal:start_date`; range capped at **400 days** |
| `sector_id` | int | Optional. Sector-scoped users are additionally restricted by `SectorFilter` |
| `employee_ids` | int[] or CSV | Optional. Capped at **500** employees per request |
| `absence_mode` | `explicit` \| `with_gaps` | Default `with_gaps` |
| `punch_source` | `biometric` \| `manual` \| `self` \| `api` \| `transfer` | Filters the daily rows to that source |
| `edit_kind` | `all` \| `request` \| `direct` | Default `all` |
| `edit_status` | string | `pending` / `approved` / `rejected` on the edit request |
| `leave_type_id` | int | |
| `leave_status` | string | `pending` / `approved` / `declined` / `rejected` |
| `office_start` | `H:mm` | Default `09:00`; drives dynamic late minutes |
| `tolerance_minutes` | int 0–720 | Default `15` |
| `page`, `per_page` | int | Employees are paginated; `per_page` max 500 |

Validation failures return `422`; a range over 400 days or a selection over 500 employees returns
`422 VALIDATION_FAILED` with the cap in the message.

## Response shape

```json
{
  "message": "Success!",
  "data": {
    "meta": { "startDate": "...", "endDate": "...", "daysInRange": 7, "sectorId": 1,
              "employeeCount": 1, "absenceMode": "with_gaps", "officeStart": "09:00",
              "toleranceMinutes": 15, "manualEditsAreDerived": true,
              "total": 1, "page": 1, "per_page": 100, "last_page": 1 },
    "summary": { "presentDays": 0, "absentDays": 5, "leaveDays": 1, "lateDays": 0,
                 "manualEditCount": 0, "leaveRecordCount": 1, "totalWorkingMinutes": 0 },
    "employees": [ { "employeeId": 21, "empId": "...", "employeeName": "...",
                     "sectorId": 1,
                     "summary": { "...": 0, "totalCheckInCount": 1,
                                  "zktecoHikvisionCheckInCount": 1,
                                  "mobileCheckInCount": 0, "outSectorCheckInCount": 0,
                                  "incompleteAttendanceCount": 0, "otherCheckInCount": 0 },
                     "dailyRows": [ { "date": "2026-07-01", "inTime": "...",
                                      "outTime": null, "workMinutes": 0,
                                      "attendanceType": "Present", "source": "api",
                                      "inDeviceType": "android", "lat": 23.7, "lng": 90.4,
                                      "address": "...",
                                      "inLat": 23.7, "inLng": 90.4, "inAddress": "...",
                                      "outLat": null, "outLng": null, "outAddress": null,
                                      "dayStatus": "P", "isLate": true,
                                      "inDeviceMatch": "unknown",
                                      "outDeviceMatch": "none" } ] } ],
    "leaves": [ { "employeeId": 1, "leaveTypeName": "...", "startDate": "...",
                  "endDate": "...", "daysInRange": 1, "status": "approved" } ],
    "manualEdits": [ { "kind": "request", "requestType": "manual_attendance",
                       "supervisorStatus": "...", "hrApprovedBy": "...", "lat": 0, "lng": 0 } ],
    "absences": [ { "employeeId": 1, "date": "2026-09-01",
                    "kind": "explicit_absent", "attendanceType": "absent" } ],
    "holidays": [ { "holidayName": "...", "startDate": "...", "endDate": "..." } ]
  }
}
```

## Grid fields on `dailyRows` (check-ins tab)

Additive enrichment in `AttendanceHistoryReportService::enrichGridFields()` — no existing field
changes, so team-attendance and integration consumers are unaffected:

- **`inLat/inLng/inAddress`, `outLat/outLng/outAddress`** — directional per-punch GPS from
  `new_attendance_requests.requestedIn/Out*` (already selected by the bulk read; null on older
  schemas). The IN side falls back to the legacy `lat/lng/address` triple, which only ever held
  the check-in fix. Check-out GPS was previously dropped on this endpoint.
- **`dayStatus`** — punch-truth day letter for the grid: `P` when the day has a punch (even on a
  holiday/weekend), else `L` with approved/HR-approved/pending leave coverage (or a stored
  `leave` type), else `H` on an approved holiday (or stored `holiday` type), else `A` on a
  working day, else `—` (ISO Fri/Sat weekend, future day, or before joining). Since the merge fix
  below, summary counts use the same punch-wins rule, so cells and `summary` totals agree; global
  `summary.absentDays` still comes from the derived `absences[]` block.
- **`isLate`** — stored `lateMinutes` or dynamic late (office_start + tolerance) > 0, excluding
  holiday-typed rows; matches the summary `lateCount` rule.
- **`inDeviceMatch` / `outDeviceMatch`** — per-punch device-sector judgement against the
  `new_attendance_devices` registry: `same` when an approved+active device's `sectorId` equals
  the employee's latest approved facility sector, `other` when it is registered to a different
  sector, `unknown` when the punch has no usable device info or no approved registry row (e.g.
  HR-sheet/manual punches, unapproved phones), `none` when there is no punch on that side (or the
  check-out was removed by the 2-minute rule). ZKTeco identifiers are normalized by stripping the
  `:pin` suffix, mirroring `AttendanceDeviceRegistryService`. Both keys and each `employees[]`
  entry's `sectorId` are stamped by `AttendancePunchPolicyService` before `enrichGridFields()` —
  the same service the team grid and overlay proxy use, so there is one source of truth.
- The SPA colours the IN time from `meta.officeStart` + `meta.toleranceMinutes` (green before
  office start, red after start + tolerance, neutral between). This is presentation-only; the
  API shape and late-minute calculation are unchanged.

## Checkout filtering (shared punch policy)

`AttendancePunchPolicyService` (applied in `build()` for both the overlay and the
`TeamAttendanceDetailsService` fallback, before `dayStatus`, `deriveAbsences()` and `summarize()`)
enforces the same 2-minute checkout rule as `/api/v1/team-attendance-details`
(`MIN_CHECKOUT_GAP_SECONDS = 120`):

- A check-out is kept only when it follows a real check-in by **at least 120 seconds** (exactly
  2 minutes is kept). Missing/unparseable check-in, out ≤ in, or a gap under 120 seconds clears
  `outTime` plus `outDeviceType`, `outDeviceIdentifier`, `outBiometricMethod`, `outLat`, `outLng`,
  `outAddress`, zeroes `workMinutes`, sets `outDeviceMatch` to `none`, and re-types an orphan
  Present/P day (no check-in and no work left) to `absent`. Holiday/Leave rows are never re-typed.
- `summary.totalWorkingMinutes` is refreshed from the surviving rows' numeric `workMinutes`, so
  dropped checkouts no longer inflate the report's total (the report `summary.totalWorkingMinutes`
  is the sum of those refreshed per-employee totals).
- `dayStatus`, `isLate`, `deriveAbsences()` and the explicit-absent (`hasPunch`) checks all see the
  filtered rows: a day whose only punch was a removed check-out is now punchless. If the row type
  was Present/P it is normalized to `absent`, so it is reported as an explicit absence.

Each employee `summary` additionally carries these additive check-in breakdown keys (existing keys
such as `presentCount`/`totalWorkingMinutes` keep their values):

| Key | Definition |
|-----|------------|
| `totalCheckInCount` | Daily rows with a non-empty `inTime` after filtering. |
| `zktecoHikvisionCheckInCount` | Check-ins whose `inDeviceType` is `zkteco` or `hikvision`. |
| `mobileCheckInCount` | Check-ins whose `inDeviceType` is `android` or `mobile`. |
| `outSectorCheckInCount` | `zkteco`/`hikvision` check-ins whose `inDeviceMatch` is `other` (device registered to a different sector than the employee's). |
| `incompleteAttendanceCount` | Check-ins with no surviving check-out (`inTime` present, `outTime` null). |
| `otherCheckInCount` | Remaining check-ins not counted as biometric or mobile (e.g. `api`, web/manual, blank device type). |

## Day merge precedence (punch-truth)

`SingleEmployeeDailyAttendanceService::mergeSourcesForDay` resolves each side independently:
**detail times → request times → log times**. Requests fill before logs so a single published
log (MIN==MAX) can no longer block a request's real out-punch, and `categorizeDayForCounts`
counts any punch-bearing day as Present regardless of the stored sheet type — sheet rows are
type-only imports (times stay null unless the attendance-write page saved the ZKTeco pre-fill),
so device/Android punches merged behind them must win. Sector-scoped reads keep null-sector
detail rows (parity with requests), and facility meta falls back to the latest approved facility
for `joiningDate` so pre-joining days don't flip nonworking→absent.

Pending requests blocked at HR approval by the device-registry gate never publish logs and sit
pending indefinitely. `php artisan attendance:blocked-pending [--days=7]` lists them grouped by
gate code (`missing_registry_device`, `device_not_approved`, `missing_sector_assignment`,
`sector_mismatch`) — fix the registry, then approve in the workflow UI. Approval stays human.
Historical gaps (days showing blank here but punched on the device platform) are recovered by the
device-platform mirror backfill (`attendance:mirror-mobile --all` there) — intake accepts any
`attDate`; fix them there, not by editing HRM rows. Decided HRM rows are never rewritten by a
re-push.

## Deployment (production is Plesk, not Docker)

Production runs on the Plesk-based server with Plesk's own CI/CD pipelines (push to `main`
deploys) — the old Docker server-transfer bundles are **local-only** now (this PC's stacks for
testing). Post-deploy on Plesk: `php artisan migrate --force` (only when a migration ships) and
run the repair/backfill commands above directly on the server. No new `.env` entry is required for
the ZKTeco overlay: `integration.zkteco_base_url` already defaults to `https://attendance.ciphercall.dev`
and `integration.team_attendance_overlay_timeout` defaults to 40 seconds in code (optional
`INTEGRATION_TEAM_ATTENDANCE_OVERLAY_TIMEOUT` override). The ZKTeco mirror sweep
(`attendance:mirror-mobile`, 30-day window, `--all` for one-off backfill) runs on the device
platform's scheduler where one exists; schedule registration is unconditional so a missing
integration token surfaces in logs instead of silently stranding the outbox. The Plesk host has
no queue/scheduler, which is why the request-path overlay exists.

## Known limitation — manual edits are derived, not audited

There is **no old/new value log** for admin attendance edits in this database. Nothing in
`user_activities` or `log_activities` is written by any attendance path. The manual-edit block is
therefore assembled from what the schema does record:

1. **`kind: "request"`** — rows in `new_attendance_requests` with
   `requestType IN ('manual_attendance','punch_correction')` inside the range, carrying the request
   times, per-direction devices, GPS, reason, status and the full supervisor/HR approver trail
   (`supervisorStatus`, `supervisorApprovedBy`, `supervisorActionAt`, `hrStatus`, `hrApprovedBy`,
   `hrActionAt`). Approver ids are resolved to display names.
2. **`kind: "direct_manual"`** — daily rows in `new_attendance_details` written directly with
   `source = 'manual'`, reported with their attendance type and last-updated timestamp.

`meta.manualEditsAreDerived` is always `true` so a client never presents this as a value-level
audit. Adding a real `attendance_edit_logs` table (old/new values) would replace this block; it is
deliberately out of scope here so the report works against an un-migrated database.

## Machine punches (ZKTeco / Hikvision)

Terminal punches do not live in this database — the companion app
`attendance backend` owns them (its `new_attendance_requests`).
This report reads them on the request path through the ZKTeco team-attendance BFF
(see the overlay note above): that works for both single-employee and
"All employees" queries and works without a queue worker/scheduler. The same
BFF safeguards full-page queries (`include_placeholders=0`, bounded GPS-accuracy ping
scan, pagination meta preserved, non-working summary parity) so all-employees totals
stay consistent with the single-employee detail page.

Since 2026-12-13 machine days are also mirrored into HRM through the same
`POST /api/v1/integration/mobile-attendance-day` endpoint the mobile mirror
uses: the ZKTeco app dispatches `MirrorMobileDayToHrm` on write (and a sweep
command for backfill), and `MobileAttendanceMirrorService` merges by
employee+day (earliest in / latest out), so a machine day and a mobile day on
the same date converge into one row. Mirrored machine rows carry
`deviceType` (`zkteco`/`hikvision`/`mixed`), the terminal serial, per-side
device type/identifier, and requestType `zkteco_daily_span` /
`hikvision_daily_span`. The mirror requires a queue/scheduler on the device host
(not present on Plesk); the request-path overlay is the fallback that still shows
those punches there. When `INTEGRATION_SERVICE_TOKEN` is provisioned on HRM the
receiver requires the matching bearer (`hash_equals`); unprovisioned deployments
keep the historical open route.

## Absence derivation (with_gaps)

`no_record` gap absences exclude, in addition to punch/leave/holiday cover:

- **weekend days** — ISO 5/6 (Fri/Sat), the house rule used by
  `AttendanceService`;
- **future dates** beyond today;
- **dates before the employee's joining date** (`EmployeeFacility.jDate/fDate`).

Explicit absent records are never skipped by these rules. The team-attendance
grid applies the identical rules (`nonworking` bucket, `nonWorkingCount`
summary key) so the two surfaces stay consistent.

## Schema tolerance

The directional GPS columns (`requestedInLat/Lng/Address`, `requestedOutLat/Lng/Address`) arrived in
a later migration. Both this endpoint and `TeamAttendanceBulkReadService` select those columns only
when `Schema::hasColumn()` says they exist, so a database restored from an older dump still serves
the report instead of failing with `Unknown column`.

## Frontend

`frontend/src/pages/attendance/AttendanceHistoryReport.jsx` — route
`attendance-history-report`, menu entry under **Machines & Attendance**, permission
`attendance.read`. It reuses `GlobalFilters`, `GlobalTable`, `PunchMeta` / `PunchLocationMap` and
the shared card/pill styling.
