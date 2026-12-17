# Attendance write page (`/attendance-write`)

Single-screen bulk editor for daily attendance: one load per sector + shift + date, one submit for all employees.

- `/attendance-write` → `src/pages/attendance/AttendanceWrite.jsx` → `AttendanceForm.jsx` (default export)
- `/attendance/:id/update` renders the same component in edit mode (filters disabled, loaded by id, saved through the legacy update call)
- `/attendance` (list) and all print/summary pages are untouched

## Layout

1. **Page head** — eyebrow + title/subtitle and the Back link; same copy in create and edit mode.
2. **Load bar** — sector, shift (filtered to the selected sector), date. Functionality is unchanged from the previous wizard:
   - sector/shift/date are disabled in edit mode;
   - the date auto-loads from `/api/v1/attendance-default-date` when sector + shift change (last approved record + 1 day — the next date to enter). A note in the bar states the source (`Auto-set · next attendance date (last approved … + 1)`), and when that date is older than 72 hours a warning points to the Bypass checkbox so backfilling stays possible;
   - editing the date requires the `attendance.overDateAttandance` permission plus the "Bypass date validation" checkbox;
   - the 72-hour rule still blocks entering new dates older than 72 hours (skipped when a record already exists for that date — update flows are not blocked).
3. **Status banners** — ZKTeco unavailable, no punches found, existing record will be updated, approved record locked.
4. **Board** — `GlobalTable` (page-scoped skin) whose summary strip is the toolbar: stat chips (Employees / Present / Absent / Leave / Holiday / punches) plus "Set attendance for all", "Set meditation for all" and "Refresh from ZKTeco" once rows are loaded.
5. **Sticky action bar** — loaded count + Cancel + Save (`Save all records` / `Update all records`), with a confirm modal showing the totals.

## Grid columns

| Column           | Cell                                                                                                              |
| ---------------- | ----------------------------------------------------------------------------------------------------------------- |
| Employee         | name + `empId` chip, `On leave` badge and punch-source chips (`ZKTeco` / `Android`; both when the day is `mixed`) |
| In time          | editable time input + device line (`ZKTeco · <serial>` / `Android · <id>`) + location line (address · lat, lng)   |
| Out time         | same device and location lines for the out punch                                                                  |
| Overtime (hours) | number input                                                                                                      |
| Attendance       | select, pre-filled from ZKTeco (see merge rules), tinted by the chosen value                                      |
| Leave type       | select                                                                                                            |
| Meditation       | select — mirrors Attendance (`Present`/`Absent`) unless set explicitly                                            |

Device and location are display-only, fetched live from ZKTeco — they are not persisted in the attendance JSON. Punch sources come from the day row's `device_type` (`zkteco` = machine, `android` = app, `mixed` = both); legacy rows without it fall back to `request_type` (`zkteco_daily_span` ⇒ machine, `self_punch`/`manual_attendance`/`punch_correction` ⇒ Android). The address shown for a punch with GPS is reverse-geocoded through the Google Geocoder (`VITE_GOOGLE_MAPS_API_KEY`); Google often leads that result with a Plus Code (`Q734+4J4, Jummapara Rd, …`), so the code prefers a street-led result and strips a leading Plus Code to keep the address human-readable, falling back to the stored address when geocoding fails. The map itself uses `VITE_GOOGLE_MAPS_MAP_ID` (falling back to `DEMO_MAP_ID`) for Advanced Markers. Maps require billing on the Google Cloud project: when Google rejects the key, `window.gm_authFailure` flips the popover to a fallback that keeps the address and coordinates and offers an "Open in Google Maps" link, instead of showing Google's error overlay over an empty canvas. Hovering (or tapping) the address opens that popover. The details page (`/attendance/:id/details`) renders the same source chips and device/location meta through `src/pages/attendance/PunchDetails.jsx` — see `ATTENDANCE_DETAILS_PAGE.md`.

## Load + pre-fill merge rules (`attendanceWriteMerge.js`)

- Employees come from the HRM backend (`getEmpSectorIdShiftId` → `processEmpData`).
- ZKTeco rows are matched by `employee_id` → `employeeId`, then `emp_id` → `empId` (case-insensitive).
- `inTime` / `outTime`: the saved value wins; a blank is filled from the ZKTeco `check_in` / `check_out` time (HH:mm).
- `attendanceType`: the saved value wins; otherwise a punch pre-fills `Present`; otherwise `Holiday` (approved holiday calendar); otherwise `Leave` (approved leave); otherwise **`Present`** (no punch — the no-punch default has been `Present` since the punch-pre-fill change; see `attendanceWriteMerge.js` and the pinned test in `tests/attendanceWriteMerge.test.mjs`).
- `overTime`, `leaveTypeId` come from the saved record; `leaveTypeId` falls back to the employee's approved leave type.
- `meditation`: the saved value wins; otherwise it mirrors the attendance type — `Present` ⇒ `Present`, `Absent` ⇒ `Absent` (`Leave`/`Holiday` leave it empty). Changing the Attendance select (or "Set attendance for all") re-mirrors it while the value is empty or still mirrors the previous type, so explicit choices like `Authorized Absence` are kept.

Date matching note: `dayKey()` normalizes a zone-bearing timestamp (`…Z`, `…+06:00`) to the `Asia/Dhaka` calendar day before comparing. Slicing the raw string put an evening-UTC punch on the following day, so the punch existed but never matched the selected date.

Punch source note: the punches come from `GET /api/v1/sector-attendance` on the ZKTeco app. That endpoint now merges the mobile punches the Android app wrote to **HRM**, so an app-only day shows its `check_in`/`check_out` without a terminal punch. It also returns GPS only when the caller sends a Bearer token; otherwise the punch objects carry `gps_redacted: true` and null coordinates.

A punch pre-fills `Present` even on a holiday so the backend's comp-off rule (Present + approved holiday ⇒ CompOff on approval) keeps working.

## Save

- No record for sector + shift + date → `POST /api/v1/attendance/upsert` creates it (pending) — see `backend/docs/ATTENDANCE_WRITE_API.md`.
- Record exists → the same endpoint updates it (payroll lock 400 / approved lock 422 still apply, and the UI shows a locked banner for approved records).
- Edit mode (`/attendance/:id/update`) keeps using `PUT /api/v1/attendance/{id}` with the full original payload (contract pinned by `tests/attendanceService.test.mjs`).

## ZKTeco source and failure handling

- Base URL: `src/services/integration/attendanceApiBase.js` (`VITE_ATTENDANCE_API_URL` → dev `http://127.0.0.1:8095` → production `https://attendance.ciphercall.dev`).
- Service: `src/services/integration/SectorAttendanceIntegrationService.js` → `GET /api/v1/sector-attendance?start_date&end_date&sector_id`.
- Unreachable → amber banner with Retry; the grid still loads with empty times.
- Zero punches for the sector + date → amber banner ("defaults to Absent — please review").
- "Refresh from ZKTeco" re-fetches and re-applies raw punch times + `Present` for punched rows after a confirm; manually entered leave, meditation and overtime values are kept.

## Tests

```powershell
node --test "tests/**/*.test.mjs"
```

- `tests/attendanceWriteMerge.test.mjs` — pins the merge rules (fill-blanks priority, Absent default, matching fallbacks, half-punches, refresh).
- `tests/attendanceService.test.mjs` — pins the upsert payload/counters and the batch lookup filters.
