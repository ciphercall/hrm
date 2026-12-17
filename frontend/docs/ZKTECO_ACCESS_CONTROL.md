# ZKTeco Access Control UI Contract

Last updated: June 20, 2026

## Source of truth

This document is the canonical frontend source of truth for ZKTeco access-control features in `frontend`.

When changing ZKTeco routes, page behavior, polling cadence, API expectations, user-management UX, or raw-log interpretation, update this file first.

The backend protocol and device ingestion source of truth lives in `attendance-backend/docs/ZKTECO_ACCESS_CONTROL.md`.

## Current frontend scope

Primary navigation location:

- page-level ZKTeco switcher / action tabs inside the ZKTeco screens

Routes:

- `/zkteco/dashboard`
- `/zkteco/register-user`

Embedded usage:

- the dashboard shell can render the same views inside the main dashboard page

## Non-negotiable architecture rules

- the frontend never talks to the machine directly
- the frontend only talks to backend HTTP APIs
- the frontend must treat backend responses as the only device state authority
- raw-log recency does not automatically mean fresh access events
- device user names and states shown in the UI are backend reconciled values, not independent frontend state

## API contract used by the frontend

Shared integration layer:

- `src/services/integration/ZktecoIntegrationService.js` (re-exported from `src/pages/zkteco/zktecoApi.js` for backward compatibility)
- `src/services/integration/SectorAttendanceIntegrationService.js` (`/api/v1/sector-attendance` punch pre-fill for `/attendance-write` and read-only punch details on `/attendance/:id/details`)
  Base URL resolution (`src/services/integration/attendanceApiBase.js`):

1. `VITE_ATTENDANCE_API_URL`
2. `http://127.0.0.1:8095` in development
3. production default `https://attendance.ciphercall.dev`

Local `.env`:

```env
VITE_ATTENDANCE_API_URL=http://127.0.0.1:8095
```

For Cloudflare quick tunnels, set `VITE_ATTENDANCE_API_URL=https://your-subdomain.trycloudflare.com` (no trailing slash) and restart Vite. The zkteco backend must allow the frontend origin via `CORS_ALLOWED_ORIGINS` or `CORS_ALLOWED_ORIGIN_PATTERNS` — see `attendance-backend/docs/INTEGRATION_API.md`.

Dashboard APIs:

- `GET /api/zkteco/stats`
- `GET /api/zkteco/access-events`
- `GET /api/zkteco/device-status`
- `GET /api/zkteco/users`
- `GET /api/zkteco/raw-logs`

Registration / sync APIs:

- `POST /api/zkteco/register-user`
- `PUT /api/zkteco/device-users/{id}`
- `DELETE /api/zkteco/device-users/{id}`
- `POST /api/zkteco/sync-device-users`
- `GET /api/zkteco/device-users-list`
- `GET /api/zkteco/registration-options`
- `GET /api/zkteco/employee-options`
- `GET /api/zkteco/known-devices`
- `GET /api/zkteco/command-status/{device_sn}/{pin}`

## Dashboard loading model

Main implementation:

- `src/pages/zkteco/ZktecoDashboard.jsx`

Current behavior:

- summary stats load first
- the active tab loads after first paint
- hidden tabs can warm in the background after the first visible tab is ready
- the dashboard refreshes visible data every 30 seconds
- all tab requests remain paginated

This means visible UI freshness is bounded by:

- backend ingestion freshness
- backend snapshot polling policy
- frontend 30-second refresh cadence

The frontend must not shorten its polling interval casually. Backend and device traffic should be evaluated first.

## What each tab really means

### Access Events

- source: parsed backend analytics from `zkteco_access_events`
- should be treated as the operator-facing history of parsed access activity
- includes events derived from both realtime `rtlog` and backfilled `querydata transaction`

### Door Status

- source: parsed backend analytics from `zkteco_device_statuses`

### Users

- source: backend device-user reconciliation from `zkteco_device_users`
- reflects device snapshots and backend-issued user changes after reconciliation

### Raw Logs

- source: `zkteco_raw_logs`
- this is an audit / debugging tab only
- it can show command polls, user syncs, heartbeats, acknowledgements, and access uploads
- it must not be presented as equivalent to access-event history

## User registration rules

Main implementation:

- `src/pages/zkteco/ZktecoRegisterUser.jsx`

Rules:

- the canonical device PIN is `employees.id`
- `employees.emp_id` is display-only context
- the operator must select sector first, then device
- the device dropdown must only show approved ZKTeco devices assigned to the selected sector
- an employee can only remain registered on one ZKTeco device at a time
- if the employee is already registered on another device, the UI should surface that and the backend must still reject reassignment until the old device registration is deleted
- if the employee is already registered on the selected device, the register form must block the duplicate create attempt and show a toast telling the operator to use edit instead
- after create, update, or delete, the frontend must refresh from backend APIs instead of assuming immediate local truth

Important behavior:

- if the device later reports a different user snapshot, the backend may overwrite the visible cached device-user row
- therefore the frontend must never pretend its local form submission is the final machine truth

## Attendance pages relationship

Attendance pages do not read the device directly.

They consume backend workflow APIs:

- `/api/v1/attendance-requests`
- `/api/v1/attendance-devices`

The attendance-write page (`/attendance-write`) additionally reads the public read-only endpoint `GET /api/v1/sector-attendance` (via `VITE_ATTENDANCE_API_URL`) to pre-fill punch times, devices and GPS locations. Its saves go only to `HRM backend` (`POST /api/v1/attendance/upsert`) — see `docs/ATTENDANCE_WRITE_PAGE.md` here and `backend/docs/ATTENDANCE_WRITE_API.md`.

Approval rules shared with attendance pages:

- a device approval popup must collect sector assignment before approving a device
- multiple smartphones may share a sector
- only one ZKTeco device may be approved for a sector
- HR approval on `/attendance-requests` must remain blocked until the source device is approved and sector-assigned
- HR rejection may still be available even when the device registry is incomplete

If a device face event is missing from attendance views, debug backend ingestion first, not the attendance table rendering.

## Expected operator behavior

Operators may see these situations and they are not frontend bugs by themselves:

- the device is online but no new access event appears yet
  - backend may still be waiting for the next transaction snapshot
- raw logs are moving but access events are unchanged
  - the machine may only be polling or sending `tabledata user`
- a deleted device row reappears later
  - the backend auto-discovers active device traffic again

## Change checklist

Any future frontend change in this area must verify all of the following:

1. routes still resolve to the same backend APIs
2. the dashboard still treats parsed backend tables as the reporting source of truth
3. the raw-log tab still behaves as a debugging surface, not an analytics surface
4. employee search and registration still use `employees.id` as the device PIN
5. polling cadence changes are documented here and justified against backend/device behavior
6. the paired backend ZKTeco document is updated in the same change
7. sector-first registration and attendance-approval gating still match backend enforcement
