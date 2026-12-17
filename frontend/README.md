# HRM ERP Frontend

React/Vite frontend for the attendance and HR web experience.

Performance audit ও প্রথম load দ্রুত করার অগ্রাধিকার: [PERFORMANCE_README.md](PERFORMANCE_README.md)।

Authoritative docs for future changes:

- `docs/ATTENDANCE_APPROVAL_WORKFLOW.md` for attendance approval and device-management pages
- `docs/ATTENDANCE_HISTORY_REPORT.md` for the Attendance history page (check-ins/check-outs with locations, manual edits, leaves, absences)
- `docs/EMPLOYEE_FACILITY_APP_USER.md` for the Android app-user toggle on the Employee Facility form and the printable credentials/QR popup
- `docs/SMS_SEND_PAGE.md` for the SMS sending page (recipient picker, composer, preview, history)
- `docs/ZKTECO_ACCESS_CONTROL.md` for ZKTeco dashboard, register-user UI, polling expectations, and API contract boundaries
- `docs/AUTH_AND_RATE_LIMITS.md` for ERP axios interceptors, JWT refresh, inactivity, and 429 handling

## Auth session (summary)

- Login stores `token`, `loginTime`, and `lastActivityTime`.
- Axios refreshes JWT once on 401; **429 never forces logout**.
- Attendance/ZKTeco pollers back off after 429; employee search is debounced.

## Attendance features — backend split

| Feature                          | Backend project                     | Frontend integration                                              |
| -------------------------------- | ----------------------------------- | ----------------------------------------------------------------- |
| Attendance requests              | `attendance backend` | `src/services/integration/AttendanceRequestIntegrationService.js` |
| Attendance devices               | `attendance backend` | `src/services/integration/AttendanceDeviceIntegrationService.js`  |
| ZKTeco dashboard + register-user | `attendance backend` | `src/services/integration/ZktecoIntegrationService.js`            |
| Supervisor assignments           | `HRM backend`                          | `src/services/AttendanceWorkflowService.js`                       |
| Registered Android faces         | `HRM backend`                          | inline via `ServiceBase`                                          |
| Login, sectors, classic HR       | `HRM backend`                          | `src/services/ServiceBase.js`                                     |

**All zkteco API calls must live under `src/services/integration/`.**

## Canonical ID rule

For attendance request enrichment (employee name, designation, department, sector), the zkteco backend must have `ERP_API_ENABLED=true` and a valid `ERP_API_TOKEN` — see `docs/ATTENDANCE_APPROVAL_WORKFLOW.md`.

When modifying attendance or ZKTeco features in this frontend:

- treat `employees.id` as the only canonical employee ID
- do not use `employees.emp_id` as the ZKTeco `pin`
- use `emp_id` only as a secondary human-readable code in labels and tables

## Local development (two backends)

Start both backends for full Machines & Attendance functionality:

1. **HRM backend** — `http://127.0.0.1:8003` (auth, sectors, supervisors)
2. **attendance backend** — `http://127.0.0.1:8095` (attendance + ZKTeco)

Frontend `.env`:

```env
VITE_BACKEND_URL=http://127.0.0.1:8003
VITE_ATTENDANCE_API_URL=http://127.0.0.1:8095
```

Start frontend:

```powershell
cd frontend
npm.cmd run dev
```

Or use the workspace script for HRM backend + frontend, and separately start zkteco via `deploy.ps1`.

URL resolution:

- `ServiceBase.js` → `VITE_BACKEND_URL` for HRM backend
- `src/services/integration/attendanceApiBase.js` → `VITE_ATTENDANCE_API_URL` for zkteco

## Production build (single origin)

The production bundle is served by the nginx edge in `deploy/` on the same
hostname as the API (`https://hrm.ciphercall.dev`), so the SPA calls
`/api/...` on its own origin. The Vite build still inlines `VITE_BACKEND_URL`,
which the deploy Dockerfile passes as a build argument:

```env
VITE_BACKEND_URL=https://hrm.ciphercall.dev
VITE_ATTENDANCE_API_URL=https://attendance.ciphercall.dev
```

Rebuild the `web` image after changing them (Vite inlines env at build time):

```bash
docker compose -f deploy/docker-compose.yml build web
```

## PowerShell note

On systems where PowerShell blocks `npm.ps1`, use `npm.cmd` instead of changing the execution policy globally:

```powershell
npm.cmd install
npm.cmd run dev
```
