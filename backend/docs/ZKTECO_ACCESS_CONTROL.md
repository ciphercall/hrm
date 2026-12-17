# ZKTeco Access Control Integration

Last updated: March 8, 2026

## Source of truth

This document is the canonical backend source of truth for the ZKTeco SenseFace 3A access-control integration in `HRM backend`.

When changing the machine protocol flow, analytics ingestion, attendance workflow mapping, command queue behavior, retention assumptions, or dashboard APIs, update this file first.

## Current architecture

The integration is hybrid ADMS / iClock.

- the machine is the active network client
- the backend never opens a direct connection to the device
- the machine continuously calls backend endpoints such as `/iclock/cdata`, `/iclock/getrequest`, `/iclock/querydata`, `/iclock/devicecmd`, and `/iclock/service/control`
- the backend can respond to device polling requests with commands such as `DATA QUERY` and `DATA UPDATE`
- the frontend never talks to the device directly; it only reads backend APIs

**The live terminals are not served by this app.** Production devices poll the device platform
(`attendance backend` at `attendance.ciphercall.dev`). This repo's `/iclock/*` controller is the legacy
path; employee lifecycle changes reach the real devices through
[`EMPLOYEE_DEVICE_SYNC.md`](./EMPLOYEE_DEVICE_SYNC.md) (one outbound event per approve/terminate).

## Device registry contract

Attendance devices are not approval-eligible until the device registry is completed.

Registry rules:

- every attendance device must be assigned to an approved sector before HR can approve attendance coming from that device
- multiple Android smartphones may be assigned to the same sector
- only one approved ZKTeco device may be assigned to a sector at a time
- ZKTeco user registration is limited to approved ZKTeco devices that already belong to a sector
- one employee may be registered to only one ZKTeco device at a time in `zkteco_device_users`
- the register-user create flow must reject attempts to register an employee who is already attached to the same ZKTeco device; operators must use edit/update flows for re-syncs instead

Practical implication:

- device discovery can still create pending registry rows automatically
- attendance requests can still be created from device traffic
- final HR approval must stop until the source device is both approved and sector-assigned
- HR may still reject a request even when the source device registry is incomplete

## Backend request flow

### 1. Device uploads raw traffic

All device traffic is stored in `zkteco_raw_logs`.

Relevant handlers live in `app/Http/Controllers/ZKTeco/AdmsController.php`.

Important endpoint roles:

- `POST /iclock/cdata?table=rtlog`
  - realtime access events when the device pushes them directly
- `POST /iclock/cdata?table=rtstate`
  - device / door status uploads
- `POST /iclock/cdata?table=tabledata&tablename=user`
  - device user snapshots
- `GET /iclock/getrequest`
  - machine asks the backend whether there are queued commands
- `GET /iclock/service/control`
  - same purpose for Security PUSH style polling
- `POST /iclock/devicecmd`
  - machine acknowledges queued commands
- `POST /iclock/querydata`
  - machine returns results for queued `DATA QUERY` commands

### 2. Raw uploads are parsed into reporting tables

The parsed analytics source of truth is:

- `zkteco_access_events`
- `zkteco_device_statuses`

`zkteco_raw_logs` is audit / forensics storage, not the reporting source of truth.

Parsing service:

- `app/Services/ZKTeco/ZktecoAnalyticsIngestionService.php`

Rules:

- `rtlog` is parsed into `zkteco_access_events`
- `rtstate` is parsed into `zkteco_device_statuses`
- `querydata tablename=transaction` is parsed into `zkteco_access_events`
- repeated uploads are deduped by stable hashes

### 3. Attendance workflow is derived from credential events

Attendance request rows are stored in `new_attendance_requests`.

Workflow service:

- `app/Services/AttendanceRequestWorkflowService.php`

Rules:

- the backend accepts both `rtlog` events and `querydata transaction` events
- only attendance-eligible credential events are converted into attendance requests
- alarm, door, and system events must not create attendance rows
- daily device punches are merged with `mergeStrategy = zkteco_daily_span`
- `requestedInTime` stays the earliest eligible punch of the day
- `requestedOutTime` stays the latest eligible punch of the day

### 4. Device user cache is backend-maintained

Current device-user cache table:

- `zkteco_device_users`

Rules:

- user snapshots from `tabledata user` update this table
- the backend may explicitly request user snapshots for reconciliation after registration or deletion flows
- periodic automatic user snapshot polling is disabled by default

## Command queue behavior

Command queue service:

- `app/Services/ZKTeco/DeviceCommandQueue.php`

Supported command families:

- `DATA UPDATE user`
- face / fingerprint update commands
- multiple delete variants for device compatibility
- `DATA QUERY tablename=user,fielddesc=*,filter=*`
- `DATA QUERY tablename=transaction,fielddesc=*,filter=*`

Important current behavior:

- multi-line acknowledgement payloads are parsed fully; more than one `ID=...` result in a single device response is supported
- `DATA QUERY` acknowledgements are successful when `Return >= 0`
- non-query commands are successful only when `Return = 0`
- successful delete acknowledgements settle sibling delete variants so stale delete commands do not keep re-firing later

## Transaction backfill strategy

This is the most important operational rule for SenseFace-style access-control devices.

Some devices do not reliably send every face event as live `rtlog`. In that case, the backend must backfill from transaction snapshots.

Current default policy:

- `ZKTECO_TRANSACTION_QUERY_STALE_SECONDS = 30`
- `ZKTECO_TRANSACTION_QUERY_COOLDOWN_SECONDS = 60`
- `ZKTECO_QUERY_COMMAND_EXPIRE_SECONDS = 120`

Meaning:

- if the backend has not seen recent credential `rtlog` or recent `querydata transaction` uploads for 30 seconds, it is allowed to queue a transaction query
- it will not queue another transaction query more often than once every 60 seconds per device
- if a queued transaction query stays `pending` or `sent` without acknowledgement for 120 seconds, it is expired so one lost command cannot block all future backfill

These defaults are intentionally aggressive because this installation uses a device that can keep polling the backend while not pushing fresh access events in realtime.

## What the database guarantees

Once an event reaches the backend, it is durable in the backend database even if the machine later deletes its own local copy.

That guarantee is provided by:

- `zkteco_raw_logs` for raw audit storage
- `zkteco_access_events` for parsed historical event storage
- `new_attendance_requests` for attendance workflow state

## What the database does not guarantee

The current architecture is not mathematically flawless against device-side deletion before upload.

This is the hard limit:

- if the machine keeps only the latest 200 transaction records locally
- and the machine does not push those events to the backend in realtime
- and more than 200 unseen events occur before the next successful backend transaction query
- then the oldest unseen events can be lost on the device before the backend ever receives them

The backend cannot recover records that were already rotated out of the device before upload.

## Current practical assessment

As of March 8, 2026, the architecture is good enough for normal traffic on this device after the polling fix, but it should not be described as flawless.

Why it is strong now:

- events are persisted in backend tables once uploaded
- access-event parsing and attendance workflow both accept transaction snapshots
- transaction polling defaults are short enough to keep recent faces visible under normal usage
- current observed event indexes do not show missing ranges after the polling fix

Why it is still not flawless:

- it still relies on the machine not deleting unseen events before the next successful upload or snapshot query
- it does not page older transaction history from the device beyond what the device itself still retains
- raw device audit storage is intentionally finite; a scheduled prune policy now limits `zkteco_raw_logs` and older parsed access history to configurable retention windows

## Retention policy

Current default retention policy:

- `zkteco_raw_logs`: keep 30 days
- `zkteco_access_events`: keep 180 days

Implementation:

- artisan command: `php artisan zkteco:prune-data`
- scheduled daily via `App\Console\Kernel`

Configuration:

- `ZKTECO_PRUNE_ENABLED=true`
- `ZKTECO_PRUNE_SCHEDULE=03:15`
- `ZKTECO_RAW_LOG_RETENTION_DAYS=30`
- `ZKTECO_ACCESS_EVENT_RETENTION_DAYS=180`

Notes:

- `zkteco_raw_logs` remains audit / troubleshooting storage, but it is no longer intended to grow forever
- pruning old raw logs means historical analytics beyond the retained raw window cannot be regenerated from raw payloads alone
- pruning `zkteco_access_events` older than 180 days intentionally limits dashboard history size; adjust the retention if the business needs longer machine-event history

## Operational recommendations

For this installation, keep these rules unless you deliberately re-test the device behavior:

- keep automatic transaction snapshot polling enabled
- do not raise the transaction cooldown above 60 seconds without traffic testing
- prefer live `rtlog` if the device can be made to send it reliably
- if the machine UI allows a higher local transaction retention threshold than 200, raise it
- monitor raw traffic for long runs of only `tabledata user` uploads with no `rtlog` or `querydata transaction`

## Frontend contract

The frontend must treat the backend as the only machine-facing authority.

Public frontend APIs:

- `GET /api/zkteco/stats`
- `GET /api/zkteco/access-events`
- `GET /api/zkteco/device-status`
- `GET /api/zkteco/users`
- `GET /api/zkteco/raw-logs`
- user registration and reconciliation endpoints under `/api/zkteco/*`

Additional registry-sensitive APIs:

- `GET /api/v1/attendance-devices`
- `POST /api/v1/attendance-devices/{id}/approve` with required `sectorId`
- `GET /api/zkteco/registration-options`
- `GET /api/zkteco/employee-options?sectorId=...`

The frontend must not infer device freshness from raw log chatter alone. Recent raw rows may only be:

- command polling
- user sync uploads
- command acknowledgements
- status uploads
- actual access events

## Troubleshooting guide

### Machine looks online but new faces do not appear

Check in this order:

1. confirm recent `/iclock/getrequest` or `/iclock/service/control` traffic exists
2. confirm whether recent `rtlog` exists
3. if not, confirm whether a recent `querydata tablename=transaction` upload exists
4. inspect `zkteco_device_commands` for recent transaction query rows
5. inspect `zkteco_access_events` and `new_attendance_requests` for the expected employee / time

### HR cannot approve an attendance request

Check in this order:

1. confirm the source device exists in `new_attendance_devices`
2. confirm the device status is `approved`
3. confirm the device has a non-null `sectorId`
4. confirm the device sector matches the request employee sector
5. for ZKTeco registrations, confirm the employee is not still attached to another `zkteco_device_users.device_sn`

### Old user names reappear

Likely causes:

- the device still reports the old name in `tabledata user`
- the canonical employee record still has the old name
- delete / update reconciliation did not finish yet

### Deleted device rows reappear

If the device is still online, that is expected.

The backend auto-registers active device traffic again from fresh incoming `/iclock/*` requests.

## Change checklist

Any future change to this integration must verify all of the following:

1. raw device traffic still stores successfully in `zkteco_raw_logs`
2. `rtlog`, `rtstate`, and `querydata transaction` still parse correctly
3. `DATA QUERY` acknowledgements with positive row counts are still treated as success
4. transaction snapshots still update both `zkteco_access_events` and `new_attendance_requests`
5. the frontend still renders only backend API state and does not invent local device state
6. this document and the frontend ZKTeco document are updated in the same change
7. sector assignment remains mandatory for device approval and HR attendance approval