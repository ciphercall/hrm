# Employee device sync (HRM → device platform)

HRM owns the employee status. The ZKTeco/Hikvision terminals belong to the device platform
(`attendance backend`, served at `attendance.ciphercall.dev`). On an approval or termination HRM posts
**one** event to that platform, which fans it out to every device and returns a per-device report for the toast.

## Triggers

| Action | Endpoint | Event sent |
|---|---|---|
| Employee status → `approved` | `POST /api/v1/emp/status/update/{id}` | `approved` (add to devices) |
| Termination → `approved` | `POST /api/v1/trm/status/update/{id}` | `terminated` (delete from devices) |
| Employee delete | `DELETE /api/v1/employees/{id}` | `terminated` |

Only a **status transition** fires. `store()`/`update()` leave the employee `pending`, which is never on a
device. `EmployeeController::statusUpdate()` also handles a direct switch to `terminated`.

The response of those three endpoints gained a `device_sync` key (additive — existing keys unchanged):

```json
{
  "message": "Employee status changed successfully",
  "device_sync": {
    "devices": [
      { "device_id": 3, "device_name": "Hikvision GR9698632", "device_type": "hikvision", "status": "updated", "reason": null },
      { "device_id": 1, "device_name": "VGU6251500098", "device_type": "zkteco", "status": "pending", "reason": "offline" }
    ],
    "summary": { "updated": 1, "pending": 1 },
    "request_id": "8f14e45f-..."
  }
}
```

The SPA turns it into a toast (`frontend/src/components/ui/deviceSyncToast.js`, wired in
`GlobalStatusUpdate.jsx`): green when every device took the change, amber with the offline devices and the
reason otherwise. Reason codes: `offline`, `not_linked`, `missing_profile`, `unsupported`, `queue_error`.

## Outbound call

`App\Services\ZKTeco\EmployeeDeviceSyncNotifier`

- `POST {INTEGRATION_ZKTECO_BASE_URL}/api/v1/integration/employee-device-sync`
- `Authorization: Bearer {INTEGRATION_SERVICE_TOKEN}` — the same shared secret the mobile-day mirror uses.
- Timeout `INTEGRATION_DEVICE_SYNC_TIMEOUT` (5 s). The call is **inline**: this app runs `QUEUE_CONNECTION=sync`
  and has no queue worker, so a job would not help.
- Payload: `event`, `request_id` (uuid), `occurred_at`, `employee {id, emp_id, pin, name}`, `sector_id`.
  `pin = employees.id`, which is what the terminals use as the PIN/employeeNo.

A device problem never breaks the HR transaction: the notify runs after the employee save / after the
termination commit, and every exception is caught and logged (`employee_device_sync.notify_failed`).

## Outbox and retry

`employee_device_sync_events` is written **before** the HTTP call:

| Column | Meaning |
|---|---|
| `request_id` | Unique idempotency key sent to the device platform |
| `employee_id`, `event`, `payload` | What to resend |
| `status` | `pending` → `sent` / `failed` |
| `attempts`, `last_error` | Delivery bookkeeping |
| `device_report`, `sent_at` | The per-device report the platform returned |

`php artisan hrm:retry-device-sync-events` runs every five minutes (only when `INTEGRATION_ZKTECO_BASE_URL` is
set) and resends pending rows; after `INTEGRATION_DEVICE_SYNC_MAX_ATTEMPTS` (5) or
`INTEGRATION_DEVICE_SYNC_EXPIRE_HOURS` (24) a row is marked `failed`. Because the resend reuses `request_id`, a
duplicate delivery cannot queue the change twice on the device platform.

The device platform then owns the second level: offline **devices** are stored there and retried by its own
`devices:retry-user-changes` cron, scoped to the exact employee×device pair. See
`attendance-backend/docs/EMPLOYEE_DEVICE_LIFECYCLE.md`.

## Configuration

| Env | Default | Meaning |
|---|---|---|
| `INTEGRATION_ZKTECO_BASE_URL` | `https://attendance.ciphercall.dev` | Device platform base URL |
| `INTEGRATION_SERVICE_TOKEN` | empty | Shared bearer; must match the device platform |
| `INTEGRATION_DEVICE_SYNC_ENABLED` | `true` | Kill switch for the whole feature |
| `INTEGRATION_DEVICE_SYNC_TIMEOUT` | `5` | Per-call timeout (seconds) |
| `INTEGRATION_DEVICE_SYNC_MAX_ATTEMPTS` | `5` | Resends before the row is marked `failed` |
| `INTEGRATION_DEVICE_SYNC_EXPIRE_HOURS` | `24` | Age after which a pending row is abandoned |

## Tests

`tests/Feature/EmployeeDeviceSyncNotifyTest.php` (fake HTTP): one POST per transition, per-device report stored,
rejected delivery stays `pending` and the cron flips it to `sent`, kill switch sends nothing.

> Note: this test uses `DatabaseTransactions` rather than `RefreshDatabase` because `migrate:fresh` cannot run on
> this repo's migration chain — `2024_11_16_122008_add_appby_crby_to_attendances_table` has both columns
> commented out, so the 2025 `view_attendance_details` migration fails on a wiped database.
