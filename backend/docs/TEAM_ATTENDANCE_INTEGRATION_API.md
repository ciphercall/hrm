# Team attendance integration API (HRM backend)

Implemented endpoints for **attendance backend** BFF aggregation.

## Authentication

`integration.auth` middleware accepts:

- User JWT (`Authorization: Bearer <login-token>`), or
- Service token (`INTEGRATION_SERVICE_TOKEN` — same value as zkteco `ERP_API_TOKEN`), or
- Tokenless read access on **master-data routes only** when `INTEGRATION_PUBLIC_MASTER_DATA` is enabled (default **true**; no `Authorization` header)

### Environment variables

| Variable | Required when | Purpose |
|----------|---------------|---------|
| `INTEGRATION_SERVICE_TOKEN` | Optional | Shared secret for zkteco / integration clients |
| `INTEGRATION_SERVICE_USER_ID` | `INTEGRATION_SERVICE_TOKEN` is set | User id impersonated for service-token calls |
| `INTEGRATION_PUBLIC_MASTER_DATA` | Optional | Default **true**; set `false` to disable tokenless master-data reads |
| `INTEGRATION_TEAM_ATTENDANCE_OVERLAY_TIMEOUT` | Optional | Default **40** seconds; server-to-server timeout for the ZKTeco team-attendance overlay read (must outlast ZKTeco's 30s `team_grid_timeout`). Code default applies if the config cache predates the key |

No `.env` changes are required for zkteco tokenless master-data enrichment when defaults are used. Set `INTEGRATION_PUBLIC_MASTER_DATA=false` to lock down tokenless access.

Tokenless `GET /api/v1/getEmployeeListSearchinfo` omits `gross_salary` and `join_date` from the JSON response. JWT and service-token callers receive the full payload.

Tokenless `GET /api/v1/integration/zkteco/resolve-pin/{pin}` is allowed when the route is named `integration.zkteco.resolvePin` and listed in `config/integration.php` `public_master_data_route_names`. The resolver service namespace must be `App\Services\ZKTeco` (matching the `app/Services/ZKTeco` directory) so Linux autoload works the same as Windows.

## Dual-auth routes (unchanged response shapes)

| Method | Path |
|--------|------|
| GET | `/api/v1/getsectorlisturl` |
| GET | `/api/v1/empfacility` |
| GET | `/api/v1/team-attendance-details` |
| GET | `/api/v1/team-attendance-details-zkteco` |

### `GET /api/v1/team-attendance-details-zkteco` (same-origin overlay proxy)

Server-to-server proxy to the ZKTeco BFF (`integration.zkteco_base_url` +
`/api/v1/team-attendance-details`) so the browser never calls `attendance.ciphercall.dev`
cross-origin (the CORS preflight is rejected in production) and the overlay works on
Plesk with no queue/scheduler. The user's bearer token is forwarded; the same query
is passed with `include_placeholders=0` forced. The shared `TeamAttendanceOverlayClient`
normalizes day-level `device_type`/`device_identifier` into
`inDeviceType`/`inDeviceIdentifier` and `outDeviceType`/`outDeviceIdentifier` when the
directional fields are missing (fixes lingering "No ZKTeo punch" labels from older BFF
payloads). After that normalization the proxy runs every employee through the shared
`AttendancePunchPolicyService` (see **Shared checkout policy** below), so overlay rows —
which replace HRM rows in the frontend merge — carry the same filtered checkouts,
device-sector matches and summary breakdown counts as `team-attendance-details`.

- `503` when `integration.zkteco_base_url` is empty.
- `401` when no bearer token is present.
- `502` with `{message: "ZKTeco attendance overlay unavailable."}` when ZKTeco is
  unreachable or returns non-2xx (callers keep the HRM grid).
- Timeout: `config('integration.team_attendance_overlay_timeout', 40)`.

### `GET /api/v1/empfacility` query params

| Param | Type | Notes |
|-------|------|-------|
| `sectorId` | string/int | Optional; empty omitted |
| `employeeId` | string/int | Optional |
| `status` | string | e.g. `approved` |
| `startDate` / `endDate` | date | Optional range on `jDate` |
| `page` | int | Default `1` |
| `limit` | **int** | Page size; default `100` (or `250` when `sectorId` set). Non-numeric values (e.g. `true`) fall back to default; max `1000`. |
| `device_registered` | `1` | When set, only employees registered on a ZKTeco device |

Response: `{ message, data, totalCount, meta: { current_page, last_page, per_page, total } }`. The team-attendance employee picker no longer passes `device_registered=1`; it uses `status=approved` and `limit=500` so all approved employees are selectable.

## Master-data routes (JWT + service token + tokenless when flag on)

| Method | Path | Route name |
|--------|------|------------|
| GET | `/api/v1/allsectors` | `getApprovedSectors` |
| GET | `/api/v1/getEmployeeListSearchinfo` | `getEmployeeListSearchinfo` |
| GET | `/api/v1/getemployeelisturl` | `getEmployeeList` |
| GET | `/api/v1/empfacility` | `integration.empfacility.index` |
| GET | `/api/v1/integration/zkteco/resolve-pin/{pin}` | `integration.zkteco.resolvePin` |
| GET | `/api/v1/integration/employee-shift-window` | `integration.employeeShiftWindow` |
| GET | `/api/v1/integration/employee-shift-windows-bulk` | `integration.employeeShiftWindowsBulk` |

The two shift-window reads are read-only and listed in `public_master_data_route_names` so the
ZKTeco aggregator's tokenless bulk prefetch (`employee_ids` chunked to 500) resolves real shift
starts/grace instead of falling back to `office_start` + `tolerance_minutes`.

`GET /api/v1/empfacility` is tokenless-readable on the same terms because the ZKTeco automation app mirrors its approved rows as the authoritative employee roster (replacing `getemployeelisturl` as the sync source). Read-only; the deployment has no service token provisioned.

A tokenless read skips the per-user sector scoping (`SectorFilter` detects the `integration_public_read` request flag and returns the query unscoped). A request that carries a JWT or a service token is scoped exactly as before, so the HRM SPA keeps seeing only the sectors its user manages. The `sectorId` query parameter still filters the result in every case.

Tokenless `resolve-pin` returns the same profile payload as authenticated callers (name, designation, department, `sectorId`). Use this for zkteco attendance-request enrichment when `ERP_API_TOKEN` is empty.

### Sector payload (source of truth for cross-project sector sync)

HRM owns sector data. Both `GET /api/v1/getsectorlisturl` (approved sectors, includes `isMealProvider` / `isSalesPoint`) and `GET /api/v1/allsectors` (approved sectors) include the portable integer `sectorCode`:

```json
{
  "data": [
    { "id": 12, "sectorCode": 12, "name": "Head Office", "isFarm": 0, "isMealProvider": 1, "isSalesPoint": 1 }
  ]
}
```

- `sectorCode` is unique across HRM sectors and is the identifier SCM, ZKTeco automation, and HRM Sales/Accounts store for cross-project matching.
- `id` remains the local HRM primary key; `sectorCode` is the value to persist outside HRM.
- Existing sectors were backfilled with `sectorCode = id`; new sectors default to their id (or the supplied code).

## Bulk integration routes

| Method | Path | Query |
|--------|------|-------|
| GET | `/api/v1/integration/attendance-details-bulk` | `employee_ids[]`, `start_date`, `end_date`, `sector_id?` |
| GET | `/api/v1/integration/attendance-logs-bulk` | `employee_ids[]`, `start_date`, `end_date` |
| GET | `/api/v1/integration/employee-attendance-meta` | `employee_ids[]`, `sector_id?` |
| GET | `/api/v1/integration/accessible-employee-ids` | `sector_id?`, `employee_ids[]?`, `device_registered?` |

`resolve-pin` is listed under master-data above (not only under bulk). Service class: `App\Services\ZKTeco\ZktecoPinResolverService` (namespace must match the `app/Services/ZKTeco` directory casing on Linux). When `face_registration_android` is missing (partial local dumps), the resolver skips that table and falls back to `employees.emp_id` / numeric `id`.

Response wrapper: `{ "message": "Success!", "data": ... }`

The `team-attendance-details` employee list includes all approved-facility employees in the user's allowed sectors.

- When `employee_ids` is omitted, every approved employee is returned (days with no attendance data are shown as absent).
- When `employee_ids` is provided, the result is restricted to those employees only. This ensures selecting a single employee on the report page returns exactly that employee.

## Shared checkout policy (2-minute rule)

`App\Services\Attendance\AttendancePunchPolicyService` is the single source of truth applied to
`/api/v1/team-attendance-details`, the `/api/v1/team-attendance-details-zkteco` overlay proxy and
the Attendance history report. `MIN_CHECKOUT_GAP_SECONDS = 120`:

- A check-out is **kept** only when it follows a real check-in by **at least 120 seconds**
  (exactly 2 minutes is kept; valid checkouts are returned untouched).
- A check-out is **removed** when the check-in is missing or unparseable, when it is at or before
  the check-in (same time / reversed), or when the gap is under 120 seconds.
- Removing a check-out clears `outTime`, `outDeviceType`, `outDeviceIdentifier`,
  `outBiometricMethod`, `outLat`, `outLng` and `outAddress` to `null`, zeroes `workMinutes`, sets
  `outDeviceMatch` to `none`, and re-types an orphan Present/p day (no check-in left and no work)
  to `absent`. Holiday/Leave types are never re-typed.
- `summary.totalWorkingMinutes` is refreshed as the sum of the surviving daily rows' numeric
  `workMinutes`.
- Out-side device/GPS metadata is only populated when the check-out survives.

For every daily row the policy also stamps `inDeviceMatch` / `outDeviceMatch` and each employee
gets `sectorId` (latest approved `employee_facilities` sector) plus these additive check-in
breakdown keys on `summary` (existing keys keep their values):

| Summary key | Definition |
|-------------|------------|
| `totalCheckInCount` | Daily rows with a non-empty `inTime` after filtering. |
| `zktecoHikvisionCheckInCount` | Check-ins whose `inDeviceType` is `zkteco` or `hikvision` (case-insensitive). |
| `mobileCheckInCount` | Check-ins whose `inDeviceType` is `android` or `mobile`. |
| `outSectorCheckInCount` | `zkteco`/`hikvision` check-ins whose `inDeviceMatch` is `other` (biometric punch registered to a different sector than the employee's). |
| `incompleteAttendanceCount` | Check-ins with no surviving check-out (`inTime` present, `outTime` null) after filtering. |
| `otherCheckInCount` | Remaining check-ins not counted in `zktecoHikvisionCheckInCount` or `mobileCheckInCount` (e.g. `api`, web/manual, blank device type). |

Device-match verdicts on `dailyRows[].inDeviceMatch` / `dailyRows[].outDeviceMatch`:

| Value | Meaning |
|-------|---------|
| `none` | No punch time on that side, or the check-out was removed by the 2-minute rule. |
| `unknown` | Device type/identifier missing, identifier is `multiple`, no approved+active registry row, or the employee/device sector is missing. |
| `same` | Registered device's `sectorId` equals the employee's latest approved facility sector. |
| `other` | Registered device belongs to a different sector. |

ZKTeco identifiers strip the `:pin` suffix before the registry lookup (mirrors
`AttendanceDeviceRegistryService`); latest approved+active, non-ignored `new_attendance_devices`
row wins.

## `team-attendance-details` daily row fields

Each `dailyRows[]` entry includes:

| Field | Type | Notes |
|-------|------|--------|
| `workMinutes` | integer | Whole minutes of work for the day (rounded from punch span when computed from in/out times). Forced to `0` when the check-out is removed by the shared 2-minute rule. |
| `totalWorkingMinutes` (summary) | integer | Sum of surviving daily `workMinutes` for the employee in range (refreshed after checkout filtering). |
| `attendanceType` | string\|null | Punch-truth for Team Attendance: HR-sheet **Present** with null/blank in/out and `workMinutes<=0` is returned as **absent**. Holiday/Leave unchanged. An orphan check-out (no check-in) whose removal leaves no punches is normalized to **absent** too. |
| `inDeviceType` / `outDeviceType` | string\|null | Source device type for the in/out punch (`zkteco` or `android`), when available from a matching attendance request. Overlay rows from ZKTeco are normalized from day-level `device_type` when directional fields are absent. `outDeviceType` is `null` when the check-out did not survive the 2-minute rule. |
| `inDeviceIdentifier` / `outDeviceIdentifier` | string\|null | Device identifier for the in/out punch. `outDeviceIdentifier` is `null` when the check-out did not survive. |
| `inDeviceMatch` / `outDeviceMatch` | string | `same` \| `other` \| `unknown` \| `none` device-sector judgement (see **Shared checkout policy**). |
| `lat` / `lng` / `address` | number/string\|null | Shared punch location (from the matching attendance request) used for the Google Map hover popover. |
| `outLat` / `outLng` / `outAddress` | number/string\|null | Directional check-out GPS; cleared to `null` when the check-out is removed. |

Summary breakdown keys (`totalCheckInCount`, `zktecoHikvisionCheckInCount`, `mobileCheckInCount`,
`outSectorCheckInCount`, `incompleteAttendanceCount`, `otherCheckInCount`) are documented under
**Shared checkout policy** above.

Fractional Carbon `diffInMinutes` values are normalized to integers in `SingleEmployeeDailyAttendanceService` before the API responds.

## Repair empty Present rows

HR dual-write stores sheet Present with null or blank punches. To heal stored `new_attendance_details`:

```bash
php artisan attendance:repair-empty-present --pretend
php artisan attendance:repair-empty-present --force
```

Sets `attendanceType` to `absent` where type is Present/p, in/out are null (blank strings treated as null on the read path), workMinutes is 0, and there is no `new_attendance_logs` punch that day. Does not change Holiday or Leave.
