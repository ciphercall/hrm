# Attendance write API (bulk upsert)

**Scope:** the `/attendance-write` page of `frontend` and the `POST /api/v1/attendance/upsert` endpoint of this backend.

## Why it exists

The attendance-write page edits **every employee of a sector + shift for one date at once**, pre-filled from ZKTeco punch data. The legacy flow had two separate paths — `POST /api/v1/attendance` to create a day and `PUT /api/v1/attendance/{id}` to edit an existing one — and the create path rejected dates that already had a record (`400 Already exists!`). The upsert endpoint collapses the two so one submit always lands: it creates when the day has no record and updates it when it does.

## Endpoint

```
POST /api/v1/attendance/upsert
```

- Auth: Bearer JWT — registered inside the same `jwt.verify` group as `/api/v1/attendance` (`routes/api.php`).
- Body: `multipart/form-data` (same shape the create/update calls already use).

| Field | Type | Notes |
|---|---|---|
| `date` | `YYYY-MM-DD` | required |
| `sectorId` | integer | required |
| `shiftId` | integer | required |
| `attendance` | array | per employee: `empId`, `employeeId`, `empName`, `inTime`, `outTime`, `overTime`, `attendanceType`, `leaveTypeId`, `meditation` |
| `presentCount` `absentCount` `leaveCount` `holidayCount` | integer | cached counters stored on `attendances` + `new_attendance_infos` (computed client-side, stored as received) |

### Behaviour

1. Looks up `attendances` for `sectorId + shiftId + date` with status in `Approved/approved/pending/Pending` (the same set the legacy duplicate guard uses).
2. Found → delegates to the existing `update()` path: payroll lock (400), approved lock (422), duplicate guard, then `AttendanceDualWriteService::updateBoth()` — the record returns to `pending` and `new_attendance_*` is re-synced.
3. Not found → delegates to the existing `store()` path: duplicate guard, then `createBoth()` — old row + new tables inside one transaction.

Responses mirror store/update: `{message, data: AttendanceResource}` with 200; failures as in the legacy paths (`400 / 404 / 422 / 500`).

### What it deliberately does not do

- No schema change — `AttendanceDualWriteService`, `attendances`, `new_attendance_infos` and `new_attendance_details` keep working for payroll, summaries, prints and the mobile workflow.
- No bypass of the payroll lock or the approved lock.
- `AttendanceDualWriteService::normalizeAttendanceItems()` still runs: `Leave`/`Holiday` are nulled unless an approved leave/holiday exists for that employee/date, and null types auto-fill to Leave/Holiday. `Present`/`Absent` pass through.

## Related endpoints used by the page

| Need | Endpoint |
|---|---|
| Existing batch for the day | `GET /api/v1/attendance?startDate&endDate&sectorId&shiftId&page=1` (client filters the exact date) |
| Employees by sector + shift (+ date for leave info) | `GET /api/v1/getEmpSectorIdShiftId?shiftId&sectorId&date` |
| Create-path guards (previous pending / same-day record / sequential date) | `GET /api/v1/att-val-on-load?sectorId&shiftId&date` — skipped when a batch already exists |
| Next attendance date | `GET /api/v1/attendance-default-date?sectorId&shiftId` |

## Verification notes (local stack)

- `phpunit.xml` has **no test database configured** and two migrations create `new_attendance_requests` — a fresh `migrate` on an empty database collides. Do not add `RefreshDatabase` tests for this area; verify against the running stack instead.
- Live check: login → `POST /api/v1/attendance/upsert` (create) → repeat with an edit (update, record returns to pending) → approve the record and repeat (expect 422) → if the sector+month has a payroll row, expect 400.
