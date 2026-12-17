# Attendance details page (`/attendance/:id/details`)

Read-only view of one saved attendance batch (sector + shift + date) that also shows the live ZKTeco punch details.

- `/attendance/:id/details` → `src/pages/attendance/AttendanceDetails.jsx`
- Saved batch: `AttendanceService.getOne(id)` (times, types, leave, meditation — device/location are not persisted).
- ZKTeco punches: `fetchSectorAttendance(sectorId, date)` from `SectorAttendanceIntegrationService`, matched with the same helpers the write page uses (`indexZkEmployees` by `employee_id` / lowercased `emp_id`, then `findZkPunch` per saved row).

## Layout

1. **Header** — title, Print Viewer toggle (`attendance.print`), Edit link (`attendance.update`), Back.
2. **Profile strip** — attendance #, sector, shift · date, status pill.
3. **Summary sections** — attendance counts and schedule/approval.
4. **Employee table** (`GlobalTable`, horizontal edge control) — one row per saved employee:
   - **Employee** — name, `empId` chip, punch-source chips (`ZKTeco` / `Android`; both on a `mixed` day).
   - **In time / Out time** — the saved time, or the matched ZKTeco punch time when the record has none (saved value wins, same precedence as the write page), plus the same two-line punch meta as the write page: device (`ZKTeco · <serial>` / `Android · <id>` / both) and location (address · lat, lng). Rows without a ZKTeco punch show `No ZKTeco punch`.
   - **Overtime, attendance, leave type, meditation** — as saved.
5. **ZKTeco unreachable** → amber banner with Retry; the saved times stay visible.

The print viewer still renders `employeePdfColumns` (times only — no device/location).

## Shared rendering

`src/pages/attendance/PunchDetails.jsx` exports `PunchMeta` and `PunchSourceChips`, used by both this page and `/attendance-write` so the two render identically. Source classification lives in `attendanceWriteMerge.js` (`punchSources`, `punchDeviceLabel`) and is pinned by `tests/attendanceWriteMerge.test.mjs`.
