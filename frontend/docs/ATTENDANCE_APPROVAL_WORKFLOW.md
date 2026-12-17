# Attendance Approval Workflow

Last updated: June 20, 2026

## Documentation authority

For ZKTeco dashboard routes, raw-log interpretation, frontend polling cadence, and user-management UI behavior, use `docs/ZKTECO_ACCESS_CONTROL.md` as the canonical frontend source of truth.

Attendance-device operations, supervisor assignment pages, Android face registrations, and ZKTeco machine pages are grouped in the sidebar under `Machines & Attendance`, not under `HR`.

This file remains the source of truth for the general attendance approval pages and workflow UX.

## Integration entry point

All calls to **attendance backend** live in:

```
src/services/integration/
├── attendanceApiBase.js
├── IntegrationApiClient.js
├── AttendanceRequestIntegrationService.js
├── AttendanceDeviceIntegrationService.js
├── TeamAttendanceIntegrationService.js
└── ZktecoIntegrationService.js
```

Do not add new `/api/v1/attendance-*` or `/api/zkteco/*` fetch/axios calls outside this folder.

## Backend split

| Feature                                                                                   | Backend                             | Env var                                     |
| ----------------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------- |
| Login, sectors, supervisor assignments, Android faces, classic HR                         | `HRM backend`                          | `VITE_BACKEND_URL` (default `:8003`)        |
| Attendance requests, devices, ZKTeco dashboard/register, **team attendance details grid** | `attendance backend` | `VITE_ATTENDANCE_API_URL` (default `:8095`) |

Local `.env`:

```env
VITE_BACKEND_URL=http://127.0.0.1:8003
VITE_ATTENDANCE_API_URL=http://127.0.0.1:8095
```

### Cloudflare quick tunnel (remote demo)

1. Start zkteco stack on port **8095** (see workspace `SERVER_COMMANDS.md`).
2. Run a quick tunnel to the zkteco app:

```powershell
& "C:\Program Files (x86)\cloudflared\cloudflared.exe" tunnel --url "http://127.0.0.1:8095" --no-autoupdate
```

3. Copy the printed `https://….trycloudflare.com` URL into HRM ERP `.env`:

```env
VITE_ATTENDANCE_API_URL=https://abc123-random-name.trycloudflare.com
```

4. Restart Vite (`npm run dev`). Keep `VITE_BACKEND_URL` pointed at ERP for login and supervisor pages.

The zkteco backend accepts quick-tunnel browser origins via `CORS_ALLOWED_ORIGIN_PATTERNS` (default includes `*.trycloudflare.com`). Rebuild/restart Vite whenever the tunnel URL changes.

## Scope

The web frontend supports the two-step attendance approval flow backed by **attendance backend** for requests and devices:

- employees submit attendance requests from the Android app or ZKTeco devices
- team leaders review the requests of their assigned subordinates
- HR and super admins can review all requests and make the final decision
- supervisor assignments can be reassigned when a team leader changes or leaves
- device approval is handled separately for Android devices and ZKTeco terminals before attendance operations rely on them

## Backend URL resolution

**HRM backend** (`ServiceBase.js` / `VITE_BACKEND_URL`):

1. `VITE_BACKEND_URL`
2. `http://127.0.0.1:8003` in development
3. `https://hrm.ciphercall.dev` in production

**zkteco backend** (`src/services/integration/attendanceApiBase.js` / `VITE_ATTENDANCE_API_URL`):

1. `VITE_ATTENDANCE_API_URL`
2. `http://127.0.0.1:8095` in development
3. `https://attendance.ciphercall.dev` in production

Do not fall back to `VITE_BACKEND_URL` — machine/attendance integration APIs are on zkteco only.

## Attendance pages

### Team attendance details

Route: `/single-employee-attendance-details`

Features:

- sector and employee pickers load from **HRM backend** (`SectorService.getSecList`, `EmployeeFacilityService.getAll` with numeric `limit` e.g. `500`, `status=approved`; response uses `mergedData`). The `device_registered=1` filter is no longer passed, so the dropdown includes all approved employees, including newly-registered ZKTeco users whose device cache row has not yet landed.
- grid data loads HRM-first via `SingleEmployeeAttendanceDetailsService` → `TeamAttendanceIntegrationService.fetchTeam()` → `GET /api/v1/team-attendance-details` (HRM backend, same origin with the login JWT); the `employee_ids` filter is passed when an employee is selected; when "All employees" is selected `employee_ids` is omitted and every approved employee in the sector is returned
- after HRM responds, a best-effort overlay call goes to the same-origin HRM proxy `GET /api/v1/team-attendance-details-zkteco` (HRM calls the ZKTeco BFF server-to-server with the user's bearer, so the browser never calls `attendance.ciphercall.dev` and CORS cannot block it); overlay rows are merged by `employeeId` and any overlay failure keeps the HRM grid
- the ZKTeco overlay merges local `new_attendance_requests` (including terminal-daily spans that never mirrored to HRM) into daily in/out/device fields; its all-employees query uses `include_placeholders=0` and bounded ping/shift work, and HRM normalizes day-level `device_type` into `inDeviceType`/`outDeviceType` so device meta no longer shows "No ZKTeo punch" when a punch exists
- supports pagination, expandable daily rows, and print preview (summary / full detail)
- **Work** column displays whole minutes (`2h 13m`); ERP returns integer `workMinutes` and the UI rounds before formatting
- uses shared searchable sector/employee filters and server pagination; data is requested after Search, with applied date, office-start and tolerance snapshots
- retains the displayed records, page and applied schedule when a refresh fails; superseded requests are aborted
- provides expandable global daily tables, late/holiday text colors, and a four-section employee attendance view with complete daily rows in view printing
- **Check-in Breakdown** column sits between **Working days** and **Working time** in the summary grid, the employee detail view, the summary PDF table and the CSV export; it renders the per-employee counters the team/history APIs now return on each employee `summary`:
  - `summary.zktecoHikvisionCheckInCount` — check-ins captured on a ZKTeco/Hikvision terminal
  - `summary.mobileCheckInCount` — check-ins captured from the Android mobile app
  - `summary.outSectorCheckInCount` — check-ins captured on a terminal whose assigned sector differs from the employee's sector (device/sector mismatch, also visible per day through `dailyRows[].inDeviceMatch` / `outDeviceMatch`)
  - `summary.incompleteAttendanceCount` — check-ins without a matching checkout
  - `summary.otherCheckInCount` — optional; the cell renders **Other** only when the count is greater than 0, while the CSV keeps the column (0 when absent) so exported headers stay stable
- the **Check-in Breakdown** column footer sums the four required counters for the displayed page (`summary.zktecoHikvisionCheckInCount`, `summary.mobileCheckInCount`, `summary.outSectorCheckInCount`, `summary.incompleteAttendanceCount`) using the same `total` mapping pattern as the Attendance column; **Other** is never summed in the footer
- the breakdown is rendered straight from those summary keys — the grid, the detail panel, the summary PDF and the CSV all read the shared metadata and helpers in `src/pages/attendance/teamAttendanceFields.js` (`checkInBreakdownFields`, `checkInBreakdownEntries`, `checkInBreakdownLines`, plus the compact print helpers in the same file), so there is no client-side re-derivation, bucketing or filtering of the counts
- **2-minute checkout filtering:** the team attendance backend clears a checkout whose timestamp is less than 2 minutes after its associated check-in (an accidental double punch). The page consumes that already-filtered data — such a day shows a check-in with no checkout and is counted in `incompleteAttendanceCount` instead of producing a near-zero working span
- uses the global PDF viewer with Summary/Daily detail content and Current page/All filtered employees scope; the all-employee scope loads pages on demand in chunks of 500
- **compact print PDF layout:** the Summary print renders dense two-line cells so 60 employees fit in ~3 A4 landscape pages (down from 11) without dropping any of the six columns, labels, order or fields:
  - **Employee** — line 1 `Employee · ID`, line 2 `Designation · Joined` (`summaryEmployeeLines`)
  - **Check-in Breakdown** — grouped counters (`summaryBreakdownCompactLines`): line 1 `ZK/Hikvision · Mobile · Out-sector`, line 2 `Incomplete · Other` (Other only when its count is greater than 0); the column has no legacy `fields` list, so `TablePdfViewer` derives the picker's two grouped line entries from the compact `lines` and `lineLabels` (all five counters stay visible in those two lines)
  - **Attendance** — paired counters (`summaryAttendanceCompactLines`): line 1 `Present · Absent`, line 2 `Leave · Holiday`
  - **Working days**, **Working time** and **Late count** stay single centered values
  - density is driven by per-column props read by `TablePdfDocument.jsx`: `fontSize` (7–7.5, also sets `marginBottom: 0` / `lineHeight: 1.3`), `headerFontSize` (6.5), `paddingHorizontal` (2–4), `paddingVertical` (2), `align` and `lineLabels`; `lineLabels` keeps the print-columns picker meaningful for line-based columns
  - column widths total exactly 100% (`27% / 7% / 25% / 10% / 6% / 25%`)
  - the Daily detail print table (`dailyPdfColumns`) uses the same density props (`fontSize: 7`, `headerFontSize: 6.5`, `paddingHorizontal: 4`, `paddingVertical: 2`, centered Date/Work/Attendance-Late, left-aligned Employee) with unchanged keys, labels, widths and data lines
- forwards cancellation signals through the team attendance BFF and all-page print requests

### Attendance Requests

Route: `/attendance-requests`

Features:

- lists live records via `AttendanceRequestIntegrationService.getRequests()` → zkteco `GET /api/v1/attendance-requests`
- **server-side filters** passed as query params: `status`, `from`, `to`, `employeeId`, `sectorId`, `designation`, `department`, `limit` (see zkteco `docs/INTEGRATION_API.md`)
- table columns: employee name, **employee ID (PIN)**, sector, designation, department, date, requested time, device type, request type, workflow stage, reason, status
- response mapping uses `employee.name`, `employee.id`, `employee.designation`, `employee.department`, and `sector.name` from the integration API (same enrichment chain as the zkteco Livewire grid)
- shows action buttons only when the authenticated user can act on the row (`canSupervisorAct`, `canHrApprove`, `canHrReject`)
- uses `POST /api/v1/attendance-requests/{id}/supervisor-decision` for team leader approvals
- uses `POST /api/v1/attendance-requests/{id}/hr-decision` for HR and super admin approvals
- shows the backend blocking reason when HR approval is stopped because the source device is not yet registered and sector-assigned
- uses shared searchable sector/status filters, a paginated global table with expandable request information, CSV export and the global table PDF viewer
- opens a four-section request details view with company-header and signature printing
- asks for optional remarks and a themed confirmation before sending an approval/rejection; cancelling either dialog sends no decision request
- preserves displayed rows on refresh failures, aborts superseded filter requests and prevents overlapping background refreshes; the API limit remains 100 matching requests
- status filter includes `supervisor_approved` (awaiting HR after team leader approval)

**ERP enrichment for integration API:** employee names and metadata are resolved by zkteco using `AttendanceRequestGridPresenter` with the **`ERP_API_TOKEN` service token** configured on the zkteco backend (`config('erp.token')`). Ensure `ERP_API_ENABLED=true` and a valid `ERP_API_TOKEN` in zkteco `.env` so HRM ERP rows match the zkteco Attendance Requests page. The Livewire UI uses the bridged session token instead; both paths share the same presenter logic but different tokens.

**Query param reference** (zkteco `GET /api/v1/attendance-requests`):

| Param         | Purpose                                                  |
| ------------- | -------------------------------------------------------- |
| `employeeId`  | Exact employee PIN / model ID                            |
| `sectorId`    | Sector filter                                            |
| `designation` | ERP-backed designation filter                            |
| `department`  | ERP-backed department filter                             |
| `status`      | `pending`, `approved`, `rejected`, `supervisor_approved` |
| `from` / `to` | Request date range (`Y-m-d`)                             |
| `limit`       | Page size (default 25; frontend uses 100)                |

### Attendance Supervisors

Route: `/attendance-supervisors`

Features:

- lists live records from `GET /api/v1/attendance-supervisor-assignments`
- creates new supervisor assignments through `POST /api/v1/attendance-supervisor-assignments`
- deactivates assignments through `DELETE /api/v1/attendance-supervisor-assignments/{id}`
- loads available employee options from `GET /api/v1/attendance-supervisor-assignments/options/list`
- presents a global filter/table, expandable assignment information, CSV export and a global PDF viewer; sector filtering is sent to the API while employee/status/effective-from date filters cover the returned records (limit 100)
- creates assignments in a three-step form with sector-scoped searchable employee selectors and a responsive active-step connector; leaders cannot also be selected as subordinates, and already-assigned subordinates are excluded
- provides a four-section details view with company letterhead and signature printing
- asks for confirmation before deactivating active assignments; cancelling sends no DELETE request, and failed refreshes preserve displayed records

### Attendance Devices

Route: `/attendance-devices`

Features:

- lists live devices from `GET /api/v1/attendance-devices`
- shows both ZKTeco devices and Android attendance clients in one registry
- requires a popup sector assignment before approving a device
- allows multiple smartphones in one sector but only one approved ZKTeco machine per sector
- allows HR and super admins to approve or reject newly discovered devices
- surfaces request counts, registered ZKTeco user counts, and Android face counts
- uses the global searchable filters, paginated table, expandable rows, CSV export and table PDF viewer; filters cover up to 100 records returned by the registry
- supports status selection from the badge, gated by the API's `canApprove` / `canReject` flags; approval still collects a sector before a final confirmation
- uses themed confirmations for reject and remove actions; removal retains the backend auto-sync suppression behavior
- preserves records on refresh failure and skips overlapping, hidden-tab, rate-limited or in-progress-action background refreshes
- provides a four-section device details view with company-header and signature printing

### Registered Android Faces

Route: `/registered-android-faces`

- reads Android face registrations from the ERP endpoint `GET /api/v1/attendance-devices/registered-faces` with limit 200
- uses global search/device/status/date filters, local pagination, expandable registration fields, CSV export and global table PDF printing
- shows canonical employee model ID, employee code and ZKTeco PIN separately, preserving leading zeros in PINs and zero capture counts
- provides a four-section details view and company-header/signature printing
- remains a synced, read-only registry; statuses and registrations come from Android/backend data
- preserves the current rows and page when a refresh fails

### Registered mobile biometrics

The mobile attendance app can sign in and check in with face or fingerprint biometrics. Each enrolled device has one mobile biometric credential (a stored public key) and per-employee preferences for login and check-in.

- the Registered Android Faces page (`/registered-android-faces`) reads the face registry (`GET /api/v1/attendance-devices/registered-faces`) and enriches it with `GET /api/v1/attendance-devices/registered-biometrics` (employee, face and fingerprint credential state). The biometrics call is optional: when it fails the face registry still renders and the login-method column falls back to `—`
- each row shows a **Login methods** column (`Face`, `Fingerprint`, `Face + Fingerprint`, or `—`) next to the existing employee, device/PIN, capture, timestamp and status cells; the same value is included in the CSV export and the print/PDF columns
- **Revoke fingerprint** appears in the row action menu only while the employee has an active fingerprint credential. It asks for optional remarks, then calls `POST /api/v1/attendance-devices/registered-biometrics/{credentialId}/revoke` with `{ reason }` and refreshes the registry; cancelling sends no request
- revoking drops the stored credential on the backend, so the employee has to enrol the fingerprint on the device again before biometric sign-in or check-in works there
- the punch method (`Face` / `Fingerprint`) captured on an attendance request (`requested_in_biometric_method`, `requested_out_biometric_method`) is **separate** from the device type. `device_type` stays `zkteco` or `android` — the device registry accepts no other value — and the biometric method is shown as its own source chip on punch details plus read-only fields on attendance request details

### ZKTeco Register User

Route: `/zkteco/register-user`

Features:

- loads approved sector and device options from `GET /api/zkteco/registration-options`
- loads employee search options from `GET /api/zkteco/employee-options?sectorId=...`
- registers users through `POST /api/zkteco/register-user`
- uses `employees.id` as the device `pin`
- shows `emp_id` only as display context in the employee picker and tables
- requires selecting sector before device
- limits device choices to approved ZKTeco devices assigned to the selected sector
- blocks assigning an employee to a second ZKTeco device until the previous registration is removed

## Notes

- team leader visibility and action permissions are enforced by the backend workflow service
- HR and super admins can see and act on all attendance requests
- HR and super admins cannot approve attendance from devices that are still pending, unassigned, or assigned to a different sector than the employee request
- HR and super admins may still reject those requests when needed
- device-originated requests remain in the same workflow because the backend stores the `deviceType` on `new_attendance_requests`
- the ZKTeco dashboard now depends on backend-expanded RTLOG events, so incorrect access counts should be debugged in the backend before changing chart logic

## ZKTeco dashboard implementation notes

- route: `/zkteco/dashboard`
- the page should stay responsive while device data is loading
- summary stats load first
- the visible tab loads after first paint
- hidden tabs may warm in the background, but only after the first visible tab load completes
- hidden-tab warming is delayed so the dashboard shell and visible table stay responsive first
- the page should keep using small paginated requests instead of eager-loading large datasets
- backend source of truth for dashboard analytics is now the parsed tables in `HRM backend`:
  - `zkteco_access_events`
  - `zkteco_device_statuses`
- `zkteco_raw_logs` is audit/debug storage and should not drive visible dashboard totals, charts, or door-status tables
- the paginated `GET /api/zkteco/raw-logs` view now returns lightweight row metadata and body previews by default so the raw tab does not pull full stored payloads on every page load
- use `GET /api/zkteco/raw-logs?include_payload=1` only for explicit debugging sessions that need the full stored request content
- the Raw Logs tab may show recent command polls or `tabledata/user` sync uploads even when the Access Events tab is unchanged; that is expected and should be labeled clearly in the UI
