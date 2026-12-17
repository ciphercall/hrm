# Mobile Android Attendance API (employee_attendance)

Last updated: November 24, 2026

## Documentation authority

For ZKTeco access-control protocol, machine polling, transaction backfill, command queue behavior, and durability limits, use `docs/ZKTECO_ACCESS_CONTROL.md` as the canonical backend source of truth.

This file remains the source of truth for the shared attendance workflow contract and Android attendance APIs.

## Purpose

This backend contract supports the Flutter Android app `employee_attendance` for:

- login/profile session hydration
- face registration persistence in `face_registration_android`
- check-in/check-out request workflow in `new_attendance_requests`
- team leader and HR approval workflow on top of `new_attendance_requests`
- attendance request listing for app UI across requested, approved, and rejected records
- ZKTeco device punches flowing into the same attendance request workflow
- attendance device approval and audit visibility across Android and ZKTeco sources

## HRM is the primary mobile receiver

The Android app writes its punches **here**, to `POST /api/v1/mobile/attendance-requests`, and this
database is the authority for them. The ZKTeco backend keeps a copy of the same day for its own UI and
merges it through `POST /api/v1/integration/mobile-attendance-day` (see
[Mirroring mobile punches to ZKTeco](#mirroring-mobile-punches-to-zkteco)). Consequences:

- a mobile punch is never "missing" because the terminal app did not see it;
- a bad phone clock costs a flag, not a punch: a future stamp is clamped to server time instead of being
  refused with `future_punch` (see [Punch authority](#punch-authority-server-side-backdate-prevention));
- every store response says what was actually stored (`effective`), so the app can show the adjusted time;
- the unique key `(employeeId, attDate, requestType)` stays the single daily row on both sides — the
  mirror merges a span into it and never inserts a second row.

## Canonical identity rule

The attendance system now treats `employees.id` as the only canonical employee identifier for cross-system attendance flows.

- Android face registration stores `face_registration_android.employeeId = employees.id`
- `face_registration_android.zktecoPin` is maintained as a string copy of `employees.id`
- ZKTeco register-user operations must use `employees.id` as the device `pin`
- legacy numeric values derived from `employees.emp_id` are no longer the source of truth

## Endpoints (JWT protected, `/api/v1`)

### Face registration

- `GET /mobile/face-registration`
  - returns current authenticated employee active primary face registration payload
- `POST /mobile/face-registration`
  - upserts current employee face registration
  - payload keys: `avgEmbedding`, `captureEmbeddings`, `adaptiveEmbeddings`, `captureCount`, `registrationQuality`, `registeredAt`
  - device payload keys: `deviceIdentifier`, `deviceName`, `deviceModel`, `deviceVendor`
  - backend registers or refreshes the mobile device in `new_attendance_devices`

### Mobile holidays (July 2026)

- `GET /mobile/holidays`
  - JWT protected; returns approved holidays filtered by the authenticated employee's department
  - optional query: `from`, `to` date range

### Attendance requests

- `GET /mobile/attendance-requests?status=requested&limit=100`
  - returns authenticated employee records
  - maps DB `pending` => API `requested`
  - when `status` is omitted, returns the latest attendance records across workflow states
  - response fields now include `deviceType`, `workflowStage`, `supervisorStatus`, and `hrStatus`
  - each record also carries `lat`, `lng`, `gpsAccuracyMeters`, `lateMinutes`, `outsideWindow`, `timeSource`
    and `integrityFlags` (see `docs/ATTENDANCE_INTEGRITY.md`)
- `POST /mobile/attendance-requests`
  - submits check-in/out request
  - required: `direction` (`in` / `out`)
  - **always required** (this endpoint only serves the Android app): `lat`, `lng`, `gps_accuracy`
  - optional: `requestedInTime`, `requestedOutTime`, `address`, `reason`, `face_registration`, `gps_mocked`, `gps_timestamp`, `client_internet_time`, `time_source`
  - device payload keys: `deviceIdentifier`, `deviceName`, `deviceModel`, `deviceVendor`
  - upserts one daily `self_punch` request row and updates in/out fields
  - stores `deviceType=android`
  - stores the persistent Android `deviceIdentifier` on the attendance request
  - persists `lat`, `lng`, `gpsAccuracyMeters`, `lateMinutes`, `outsideWindow`, `timeSource`, `integrityFlags`
  - response `201` carries an `effective` block read back from the stored row:
    `{"inTime": "...|null", "outTime": "...|null", "timeAdjusted": bool}` — what the day actually holds
    after the merge, which is not always what was posted (an already-decided day keeps its own times).
    `timeAdjusted` is `true` when a future stamp had to be pulled back to server time, and `warning`
    is then `"punch_time_clamped_to_server_time"` (otherwise `null`)
  - **GPS is mandatory** — see [GPS requirement](#gps-requirement-android) below
  - **shift window:** both directions are evaluated by `App\Services\ShiftWindowService` against internet
    time; see [Shift window rules](#shift-window-rules) below
  - pinned by `tests/Feature/MobileCheckInWindowTest.php`, `tests/Feature/AttendanceShiftWindowTest.php`
    and `tests/Feature/AttendanceGpsRequirementTest.php`; the Android app pre-flights the same window
    client-side (`lib/utils/check_in_window.dart` in `Attandance_App`), so a stale device clock cannot
    produce a submitted-then-rejected punch

### GPS requirement (Android)

An Android punch is only evidence when it says where it happened, so the endpoint refuses a punch that
cannot prove its location. `direction` is validated first; the GPS rules answer a tiny 422 envelope the
app already knows how to display:

| Condition | Response |
| --- | --- |
| `lat` or `lng` missing, non-numeric, out of range (`±90` / `±180`), or exactly `0,0` ("null island") | `422 {"success": false, "message": "gps_required"}` |
| `gps_accuracy` missing or above `attendance.max_gps_accuracy_meters` (default **100 m**) | `422 {"success": false, "message": "gps_untrusted"}` |
| `gps_mocked = true` (the OS reports a mock provider) | `422 {"success": false, "message": "gps_untrusted"}` |
| `gps_timestamp` older than `attendance.max_punch_gps_age_seconds` (default **120 s**) | `422 {"success": false, "message": "gps_untrusted"}` |

The accepted fix is stored on the request (`lat`, `lng`, `gpsAccuracyMeters`). `POST
/mobile/attendance-requests/{id}/location` still exists for the "punch first, fix the GPS later" flow,
but it is now bounded:

- the request must belong to the authenticated employee, otherwise `422 {"success": false, "message":
  "attendance_request_not_owned"}`;
- when the punch already carries coordinates, the new ones may not be more than **1 km** away, otherwise
  `422 {"success": false, "message": "location_mismatch"}` — a backfill may sharpen a fix, it may not
  relocate a punch.

### Shift window rules

`App\Services\ShiftWindowService` is the only implementation of "which shift is this employee on, and is
this punch inside it". It resolves the employee's shift from the latest approved `employee_facilities`
row and returns:

```php
[
  'state' => 'open' | 'before' | 'late' | 'after' | 'no_shift',
  'shift' => ['id' => 7, 'name' => 'Morning', 'start_time' => '09:00:00', 'end_time' => '17:00:00', 'sector_id' => 3],
  'deadline' => '2026-03-08T09:15:00+06:00',
  'late_minutes' => 0,
  'grace_minutes' => 15,
  'at' => '2026-03-08T09:05:00+06:00',
]
```

| Direction | Deadline | `late` | `after` |
| --- | --- | --- | --- |
| `in` | shift start + `checkin_grace_minutes` (default **15**) | punch after the deadline | punch more than 4 h past the shift end |
| `out` | shift end + `checkout_grace_minutes` (default **15**) | punch after the deadline (early check-outs stay `open`) | punch more than 4 h past the shift end |

- a deadline that lands more than 12 hours ahead of the punch belongs to yesterday, so a night shift
  (22:00–06:00) checked at 00:30 is measured against **last** night's start, not tonight's;
- `before` only exists for `direction=in` (an early check-in) and is never a refusal;
- exactly on the deadline is still accepted;
- `late_minutes` is whole minutes past the deadline, `0` for `open` / `before` / `no_shift`;
- **`no_shift` fails open** for the app: no approved facility, no `shiftId`, or no `startTime` means no
  window and no refusal — a gap in HR data must never lock a member of staff out. The punch is still
  tagged with `integrityFlags.shift_state = "no_shift"`.

Refusals are only for the Android **check-in** (`self_punch`, `direction=in`) path, and only while
`attendance.strict_shift_window` is `true`; with it `false` the punch is accepted and logged.

**A check-out is never refused on the window.** The officer already punched in, and a closed window
must not trap them on site, so `direction=out` always returns `201` with `outsideWindow` /
`lateMinutes` recorded for HR. `no_shift` is likewise never a refusal for either direction.

### Face sign-in credential

Face sign-in does not use an access token: a JWT expires after `jwt.ttl` (1440 minutes) and
`refresh` blacklists the token it consumes, so a token-based face sign-in worked once at best.

| Step | Endpoint | Notes |
| --- | --- | --- |
| enrol | `POST /api/v1/mobile/biometric-credentials` with `method: "face"` and `secret` | authenticated; stores `Hash::make(secret)` in `secretHash`, one active face row per device |
| sign in | `POST /api/v1/mobile/face-login` `{credentialId, secret, deviceIdentifier?, lat?, lng?, accuracy?}` | public, `throttle:20,1`; returns `{token, token_type, expires_in}` |

- Unknown, revoked and wrong-secret all answer the same **401**, so the route cannot be used to probe
  credential ids.
- The coordinates are **recorded, never enforced**: they land on
  `lastUsedLatitude` / `lastUsedLongitude` / `lastUsedAccuracyMeters` for HR, and a missing fix does
  not refuse the sign-in.
- A fingerprint row has no `secretHash`, so it can never mint a face session.
- Pinned by `tests/Feature/MobileFaceLoginTest.php` (written; not yet executed — see that file's note
  about the development database).

```
422 {"success": false, "late_minutes": 26, "shift_state": "late",
     "message": "Check-in is closed. Your \"Morning\" shift started at 09:00 AM and the 15-minute grace period ended at 09:15 AM. Please contact HR if this punch must be recorded."}
```

`late` and `after` produce the same envelope for **check-in** (`Check-in is closed`) with the shift
name, the anchor time and the deadline; a check-out produces no envelope at all. `requestType`
`manual_attendance` and `punch_correction` are never gated: they are someone fixing a record after the fact.

**Terminal punches are never refused.** ZKTeco punches are recorded whatever the window says; a late one
is stored with `lateMinutes > 0`, `outsideWindow = true`, `timeSource = "terminal"`. An employee with no
shift gets `lateMinutes = 0` / `outsideWindow = false`. See `docs/ATTENDANCE_INTEGRITY.md`.

### Internet time

`App\Services\InternetTimeService` is the clock every attendance decision uses — not `Carbon::now()` and
never the phone's clock. It fetches the HTTP `Date` response header from `https://www.google.com`,
`https://www.cloudflare.com` and `https://www.microsoft.com` concurrently (`Http::pool`, 2 s connect and
total timeout), estimates each instant as `DateHeaderEpoch + rtt/2` (half the round trip compensates for
the one-way delay) and keeps the **median**. The offset (`internetEpoch - microtime(true)`) is cached for
`attendance.internet_time_cache_seconds` (default **300 s**) under `internet_time:offset`, together with
the source label, the sample count and the spread (max−min, ms).

When every host fails the service falls back to `Carbon::now()` and caches that fallback for **60 s**
only, so it retries soon. It never throws. `GET /api/v1/time` exposes exactly this state, including
`healthy` (a real sample, computed within the last 10 minutes) and the `source` label.

A frozen Carbon test clock (`Carbon::setTestNow`) always wins, so the suite never depends on outbound
HTTP; nothing in production freezes the clock.

### Device clock drift

`POST /mobile/attendance-requests` accepts `client_internet_time` (what the phone believes the internet
time is) and `time_source` (`internet` | `none`). When `client_internet_time` is present it is compared
with `InternetTimeService::now()`:

- difference ≤ `attendance.max_device_time_drift_seconds` (default **120 s**) → accepted, the drift is
  stored in `integrityFlags.device_time_drift_seconds`;
- difference above it → a `time_drift` row is written to `mobile_integrity_events` and the punch is
  refused with `422 {"success": false, "message": "device_time_untrusted"}`.

A `self_punch` that sends **no** `client_internet_time` is now refused as well
(`422 client_time_required`) while `attendance.require_client_time` is true (default). The check used to be
skipped when the field was missing, which made the whole drift guard optional for any client that simply
omitted it. Set `ATTENDANCE_REQUIRE_CLIENT_TIME=false` to restore the old fail-open behaviour.

This rule is unchanged and still active: clamping a future event time (below) does not replace it. A
`client_internet_time` further than the threshold from server time is still a `422 device_time_untrusted`;
only the *event time* of a future-dated punch is corrected instead of refused.

### Punch authority (server-side backdate prevention)

The app derives its punch instant from internet time and the update screen is supposed to block a stale
build — but `UpdateGate` fails open (a manifest fetch that cannot reach GitHub renders the app), and a
modified APK can skip the gate entirely. The server therefore enforces the rules the update mechanism was
meant to guarantee. All of them apply to `requestType = self_punch` only; `manual_attendance` and
`punch_correction` keep their HR escape hatch.

| Rule | Config key (default) | Verdict |
|---|---|---|
| Punch must carry a client clock | `attendance.require_client_time` (`true`) | `422 client_time_required` |
| Punch day must be today | — (always on) | `422 backdated_punch` (two or more days back) |
| Punch may not be too old | `attendance.max_punch_age_minutes` (`720`; `0` disables) | `422 backdated_punch` |
| Punch may not be in the future | `attendance.max_future_skew_seconds` (`120`) | accepted, **clamped** to `InternetTimeService::now()` and flagged (`effective.timeAdjusted = true`) |
| App build must be current | `attendance.min_app_version_code` (`0` = off) / `min_app_version_name` (`''`) | `426 app_outdated` |

Notes:

- **A future stamp is corrected, not refused.** A phone whose clock runs ahead would otherwise lose a
  punch it genuinely made, so anything more than `max_future_skew_seconds` ahead of server time is moved
  back to `InternetTimeService::now()` (also fixing `attDate`), recorded as
  `integrityFlags.punch_time_clamped = {submitted, effective}` and reported through the `201`
  `effective.timeAdjusted` flag. The refusal survives only for what an honest phone cannot produce: a
  day two or more days back, or a stamp older than `max_punch_age_minutes`.
- A **backdated** stamp inside `max_punch_age_minutes` stays accepted as before: no clock path refuses it,
  it is merged into the day it belongs to.
- The attendance **date** is no longer taken from the client's `attDate`. `AttendanceRequestWorkflowService`
  derives it from the punch timestamp in the `Asia/Dhaka` app timezone, so a posted `attDate` can no longer
  move a punch to another day (it is also the daily upsert key).
- The version gate compares an explicit `versionCode` against `min_app_version_code` and compares the
  `User-Agent` version name (`HRMAttendance/2.2 (Android; Flutter)`) against `min_app_version_name`. It never
  compares a *name* to a *build number* — that would refuse every current APK.
- An already-decided day (supervisor/HR status not `pending`) keeps its punch times: a later re-punch no
  longer silently replaces an approved time, and no longer resets the approvals. A correction must carry a
  `reason` or use `punch_correction`.


### New attendance endpoints

| Method | Path | Guard | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/time` | public, `throttle:attendance-time` (120/min/IP) | `{success, internet_time, source, sample_count, spread_ms, healthy, timezone}` |
| `GET` | `/api/v1/mobile/shift-window` | JWT | `{success, employee_id, shift:{id,name,start_time,end_time,sector_id}\|null, grace_minutes, internet_time, timezone, window:{in:{...}, out:{...}}}` |
| `POST` | `/api/v1/mobile/integrity-events` | JWT, `throttle:30,1` | record a gps/clock integrity report; flags the device |
| `GET` | `/api/v1/integration/employee-shift-window?pin=` | `integration.auth` (same guard as `integration/zkteco/resolve-pin/{pin}`) | mobile shift-window payload **plus** `pin` and `employee_name` for the ZKTeco app |
| `GET` | `/api/v1/integration/employee-shift-windows-bulk?employee_ids=` | `integration.auth`; route name `integration.employeeShiftWindowsBulk` is in `public_master_data_route_names` | tokenless-friendly bulk shift-window lookup (max 500 ids per call) prefetched by the ZKTeco team-attendance aggregator so late minutes use real shifts |
| `POST` | `/api/v1/integration/mobile-attendance-day` | none — plain cross-domain route, no `integration.auth`, no service token | mirror intake: one employee-day span merged into `new_attendance_requests` |

`POST /mobile/integrity-events` accepts `type` ∈ `gps_mock`, `mock_location_app`, `time_drift`,
`clock_jump`, `implausible_jump`, plus `detail` (array), `deviceIdentifier` (required), `deviceName`,
`clientInternetTime`, `deviceTime`. It answers `{success: true, id, recorded_at}` and, when a
`new_attendance_devices` row exists for that `deviceIdentifier`, merges `meta.integrityFlaggedAt` into it
without touching the other meta keys.

## Biometric credentials (fingerprint + face)

Device-bound biometric login and check-in beside the face-template flow. The app keeps an ECDSA P-256
keypair in Android Keystore and enrols only the **public** key; every proof is a signature over a
server-issued nonce. PHP `openssl` verifies it — no extra composer packages.

### Endpoints

| Method | Path | Guard | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/v1/mobile/biometric-challenge` | public, `throttle:biometric-challenge` (30/min/IP + 5/min per `credentialId`) | issue a 90 s nonce for `purpose` = `login` \| `punch` |
| `POST` | `/api/v1/mobile/biometric-login` | public, `throttle:biometric-login` (10/min/IP + 5/min per `credentialId`) | exchange nonce + signature for a JWT |
| `POST` | `/api/v1/mobile/biometric-punch-authorization` | JWT | mint a 180 s single-use punch authorization |
| `GET` | `/api/v1/mobile/biometric-credentials` | JWT | own credentials (active + revoked) + preferences |
| `POST` | `/api/v1/mobile/biometric-credentials` | JWT | enrol / re-enrol the device public key |
| `DELETE` | `/api/v1/mobile/biometric-credentials/{credentialId}` | JWT | disable own credential (`user_disabled`) |
| `PUT` | `/api/v1/mobile/biometric-preferences` | JWT | enable/disable face + fingerprint per section |
| `GET` | `/api/v1/attendance-devices/registered-biometrics` | JWT, HR/admin | SPA list of enrolled credentials |
| `POST` | `/api/v1/attendance-devices/registered-biometrics/{credentialId}/revoke` | JWT, HR/admin | SPA revoke (`admin_revoked`) |

Tables: `mobile_biometric_credentials` (public key, never serialised — `toMobilePayload()` only),
`mobile_biometric_challenges` (sha256 of the nonce, `consumedAt` makes it single-use),
`mobile_biometric_punch_authorizations` (short-lived proof that a fingerprint/face check happened on
the enrolled device).

Login reuses every account gate of `POST /api/v1/a/login` (`status`, `isBanned`, `mobileAppAccess`).
Every failure answers the same `401 {"success": false, "message": "biometric_login_failed"}`, so the
response never reveals which step failed.

### Preference JSON (`users.mobileBiometricPrefs`)

```json
{
  "login":   { "face": false, "fingerprint": true },
  "checkin": { "face": true,  "fingerprint": true }
}
```

- `login` may be all-false — that means "password only"; password login always stays available.
- `checkin` may not be all-false: at least one check-in method must stay enabled (`422`).
- `login.fingerprint = true` and `checkin.fingerprint = true` both require an active credential for the
  employee (`422` otherwise) — without one the toggle would only lock the employee out, since a
  fingerprint punch cannot be authorized.

### Enforcement rule for check-in

`MobileAttendanceController::store` derives the method from evidence, never from the request body:

1. a valid, unconsumed, unexpired `mobile_biometric_punch_authorizations` row for
   `(employeeId, direction, deviceIdentifier)` whose originating credential is still `active` →
   `requestedIn/OutBiometricMethod = 'fingerprint'`, and the row is consumed by a single conditional
   `UPDATE` (a race can never yield two fingerprint punches);
2. otherwise, a request that claims `biometric_method = 'fingerprint'` or supplies
   `biometric_authorization_id` → `422 {"success": false, "message": "biometric_authorization_required"}`
   **even when the face path is also enabled**. A claim alone never produces a fingerprint punch;
3. otherwise, `checkin.face` enabled and `face_verified` truthy → `'face'`;
4. otherwise the method is `null` — no biometric provenance is recorded.

The fingerprint-only preference set (`checkin.fingerprint` true, `checkin.face` false) still requires an
authorization for every punch, whatever the request claims.

`POST /mobile/attendance-requests` accepts three extra optional keys for this flow:
`biometric_method` (`face` \| `fingerprint`), `biometric_authorization_id` (an authorization row minted
by `POST /mobile/biometric-punch-authorization`, otherwise the newest valid row for the employee +
direction + device is used), and `face_verified` (legacy client flag; `true` defaults the method to `face`
when the face path is enabled).

Method is stored on `new_attendance_requests.requestedInBiometricMethod` /
`requestedOutBiometricMethod` and surfaced in the mobile list, the mobile store response, and the SPA
workflow payloads. `new_attendance_logs.source` stays `biometric` / `self` — the enum is untouched.

### Revocation and key invalidation

- enrolling a new `credentialId` on the same `employeeId + deviceIdentifier` revokes the previous
  active row with `revokeReason = superseded`;
- a user disabling biometrics revokes with `user_disabled`; HR revokes with `admin_revoked`;
- a revoked credential and an unknown credential both get the same
  `401 {"success": false, "message": "biometric_credential_unknown"}` from the challenge endpoint, so the
  route cannot be used to enumerate enrolled credentials; neither can ever mint a punch authorization;
- deleting the app, factory reset, or a Keystore invalidation (biometric re-enrolment, lock-screen
  change, OS upgrade on some OEMs) destroys the private key: the credential is still listed as active
  but every signature fails, so the app must re-enrol, which supersedes the dead row;
- an `employeeId` may hold several active credentials (phone + tablet) — one per device.

### Enrolment validation

`POST /api/v1/mobile/biometric-credentials` requires `publicKey` to be `≤ 2048` chars of base64 SPKI (or a
PEM block) that actually parses as an **EC P-256** key; anything else — RSA, garbage, a P-384 key — is
`422 {"success": false, "message": "invalid_public_key"}`, because the app could never sign with it. A
`credentialId` that is already active for a *different* employee is rejected with `422`.

### SPA payload (`GET /attendance-devices/registered-biometrics`)

Each row is `{ id, employee: { id, name, emp_id }, credentialId, deviceIdentifier, platform, status,
enrolledAt, lastUsedAt, methods, fingerprint: { status, credential_id, device_identifier, algorithm,
enrolled_at, last_used_at }, face: null, canRevoke }`. `methods` is `['fingerprint']` while the row is
`active` and `[]` once revoked; `face` is always `null` because the SPA merges
`/attendance-devices/registered-faces` itself, and the public key is never serialised.

### Relationship to ZKTeco `verifytype`

These app biometrics are **not** ZKTeco `verifytype` values. ZKTeco terminals report their own
fingerprint/face verification (`verifytype` `1` / `15`) inside `A&C PUSH` and `querydata` events, and
that stays a terminal-side claim the server cannot cryptographically verify. The mobile app path is
device-bound and cryptographically checked, and it is the only path that can gate a self check-in on a
server-side authorization row.

## Approval workflow

All attendance entry points now converge on `new_attendance_requests`.

- Android self check-in/check-out creates or updates one daily request row
- ZKTeco ADMS ingestion now accepts both live `rtlog` uploads and `querydata` transaction snapshots (`tablename=transaction`)
- ZKTeco device punches create or update one daily request row with `deviceType=zkteco`
- the backend classifies `A&C PUSH` event lines by `event`, `verifytype`, and `inoutstatus` instead of depending on device attendance rules
- only attendance-eligible credential events become attendance requests; alarm, door, and system events are ignored for attendance
- for ZKTeco device requests, `requestedInTime` is always the first punch of the day and remains fixed
- for ZKTeco device requests, `requestedOutTime` is always the last punch of the same day and keeps moving forward as more punches arrive
- a single ZKTeco punch currently sets both in/out to that same first event time until a later same-day punch arrives
- assigned team leaders can approve or reject subordinate requests first
- HR and super admins perform the final approval or rejection
- approved requests are published into `new_attendance_logs` so downstream attendance processing remains compatible
- backend workflow now clears impossible same-day chronology where `requestedOutTime < requestedInTime` so mobile checkout state is not blocked by stale device merges

## New web management endpoints

The web frontend uses these JWT-protected endpoints:

- `GET /attendance-requests`
- `GET /attendance-requests/{id}`
- `POST /attendance-requests/{id}/supervisor-decision`
- `POST /attendance-requests/{id}/hr-decision`
- `GET /attendance-supervisor-assignments`
- `POST /attendance-supervisor-assignments`
- `PUT /attendance-supervisor-assignments/{id}`
- `DELETE /attendance-supervisor-assignments/{id}`
- `GET /attendance-supervisor-assignments/options/list`
- `GET /attendance-devices`
- `POST /attendance-devices/{id}/approve`
- `POST /attendance-devices/{id}/reject`
- `DELETE /attendance-devices/{id}`
- `GET /attendance-devices/registered-faces`
- `GET /attendance-devices/registered-biometrics`
- `POST /attendance-devices/registered-biometrics/{credentialId}/revoke`

### Attendance supervisor assignment rules

- assignment creation now requires `sectorId`, `leaderEmployeeId`, and either `subordinateEmployeeId` or `subordinateEmployeeIds[]`
- the web page now uses select2-style dropdowns for sector, leader, and subordinate selection
- sector and leader remain single-select controls, while subordinate remains the only multi-select control
- the page must select a sector first, then load leader/subordinate options from that sector only
- the subordinate picker can create multiple rows in one submission
- `GET /attendance-supervisor-assignments/options/list?sectorId=...` returns only employees whose latest approved `employee_facilities` row belongs to that sector
- the subordinate picker now dynamically excludes employees who already have an active leader assignment in the selected sector, while still allowing the full eligible leader list
- backend validation rejects leader/subordinate selections that are not currently assigned to the chosen sector
- duplicate active mappings for the same `sectorId + leaderEmployeeId + subordinateEmployeeId` are rejected
- every subordinate can still have only one active leader at a time; creating a new mapping deactivates the older active row for that subordinate
- assignments now persist `attendance_supervisor_assignments.sectorId` so registry rows remain anchored to the sector that was chosen at assignment time

### Attendance request approval visibility

- team leaders can act from the web page when they are the currently assigned `supervisorEmployeeId` on the request
- HR approval is available to super admins, admins, users with attendance-approval permissions, and users whose role names clearly identify HR / Human Resources
- request listings remain scoped for non-HR users to themselves plus their active subordinate mappings
- the Attendance Requests web table now supports header-click sorting on all data columns; clicking a header cycles ascending, descending, then unsorted

### Attendance device registry rules

- `DELETE /attendance-devices/{id}` does not hard-delete the row; it marks the device as ignored in `new_attendance_devices`
- ignored devices are hidden from the registry page and skipped by later auto-sync so dummy/test devices do not reappear
- Android device rows are now collapsed per owner when a newer Android device identifier arrives for the same employee, which removes stale duplicate smartphone rows from the registry
- the Flutter app now sends a stable OS-backed Android identifier instead of a random per-install identifier whenever Android provides one

## Public ZKTeco integration endpoints

The frontend ZKTeco pages consume these public endpoints:

- `GET /api/zkteco/stats`
- `GET /api/zkteco/access-events`
- `GET /api/zkteco/device-status`
- `GET /api/zkteco/device-users-list`
- `GET /api/zkteco/known-devices`
- `GET /api/zkteco/employee-options`
- `POST /api/zkteco/register-user`
- `GET /api/zkteco/registration-stats`

### Attendance punch reads for the ZKTeco BFF

**This backend owns the mobile punches.** The Android app posts them here
(`POST /api/v1/mobile/attendance-requests`), while the ZKTeco app keeps its own Postgres copy of
`new_attendance_requests` for terminal punches only. Without a read from here, the ZKTeco UI can never show a
mobile check-in — which is why the companion app appeared to "miss" every app punch.

| Route | Route name | Notes |
|---|---|---|
| `GET /api/v1/integration/attendance-requests-bulk` | `integration.attendanceRequestsBulk` | `employee_ids[]` (≤500), `start_date`, `end_date`, optional `sector_id`. Returns `data.byEmployee[employeeId][YYYY-MM-DD]` with `inTime`, `outTime`, `inDeviceType`, `inDeviceIdentifier`, `outDeviceType`, `outDeviceIdentifier`, `inBiometricMethod`, `outBiometricMethod`, `deviceType`, `deviceIdentifier`, `status`, `requestType`, `lat`, `lng`, `address`. |

- It is in the tokenless allow-list (`config/integration.php`) because `INTEGRATION_SERVICE_TOKEN` and the
  ZKTeco `ERP_API_TOKEN` are both empty in the shipped environments. It is read-only and scoped to the
  employee ids the caller may see. **Move it behind the service token as soon as both sides have one.**
- `GET /api/v1/integration/attendance-details-bulk` now overlays these same punches onto the sheet rows and
  emits `source` (`detail`, `mobile`, `detail+mobile`) plus the device columns, so a sheet day backed only by
  a mobile punch is no longer returned empty.
- Sector-scoped reads keep rows whose `sectorId` is `null` (a punch recorded before a sector transfer, or
  before the facility row was approved) instead of dropping them. The employee-id set still bounds the query.
- `attendance:repair-empty-present` now skips a day that has a `new_attendance_requests` row, so it can no
  longer turn an un-reviewed mobile punch into an absence.

### Mirroring mobile punches to ZKTeco

Two directions, one rule: **span merge** — `in` is the earliest of the two sides, `out` is the latest, and
a row is never deleted or duplicated. The unique key `(employeeId, attDate, requestType)` is the merge key
on both sides, so the pass is idempotent and safe to repeat.

#### Inbound: `POST /api/v1/integration/mobile-attendance-day`

No auth guard at all. The route is registered as a plain cross-domain route outside the guards, like every
other integration endpoint in this project, and it does not use the `integration.auth` middleware, a
service token or a service user. A bearer token is accepted and ignored. One employee-day per call:

```json
{"employeeId": 42, "attDate": "2026-03-08", "inTime": "2026-03-08 09:04:11", "outTime": null, "requestType": "self_punch", "origin": "zkteco"}
```

| Field | Rules |
| --- | --- |
| `employeeId` | required, integer; an unknown employee is `422 {"success": false, "message": "unknown_employee"}` |
| `attDate` | required, `Y-m-d`; malformed values are `422 validation_failed` |
| `inTime`, `outTime` | nullable, `Y-m-d H:i:s`; in-only and out-only calls are valid |
| `requestType` | default `self_punch`; one of `self_punch`, `manual_attendance`, `punch_correction` |
| `origin` | informational (`zkteco`, `hrm`); a mirrored payload is stored, never forwarded back |

Response `200`:

```json
{"employeeId": 42, "attDate": "2026-03-08", "inTime": "2026-03-08 09:04:11", "outTime": "2026-03-08 18:02:07", "changed": true}
```

- `changed = false` (a second identical call) leaves status, supervisor, HR and workflow fields untouched;
- `changed = true` re-opens the day like a new punch: `status` / `supervisorStatus` / `hrStatus` back to
  `pending` and the decisions cleared (`supervisorStatus` is `skipped` when the employee has no team lead,
  exactly as the Android path does);
- a day a supervisor or HR already decided keeps its times and answers `changed = false`: the same lock
  the Android path applies, because a mirror must never rewrite an approved punch;
- an all-null payload never plants an empty row: with nothing to merge and nothing to create it answers
  `changed = false` and writes nothing;
- the row keeps its mobile provenance: a mirrored day is stored as `deviceType = android`, and a row that
  already carries a machine type becomes `mixed` — it is never labelled `zkteco`, whatever `origin` says
  (that field is informational only). `lateMinutes` / `outsideWindow` / `timeSource` are never rewritten
  by a mirror;
- `mirrored_at` is stamped on every call that touches the row, including a no-op `changed = false`, and it
  is written with the query builder so `updated_at` does not move. That is what stops the outbound sweep
  from re-sending the same day: bumping `updated_at` would re-arm `mirrored_at < updated_at` forever.

#### Outbound: `App\Jobs\MirrorMobilePunchToZkteco`

Every successful `self_punch` store dispatches the job with `dispatchAfterResponse()`, so the HTTP call only
runs once the officer already holds their `201`. A slow or unreachable ZKTeco backend can therefore neither
delay nor fail the punch, even on a deployment with `QUEUE_CONNECTION=sync`. An empty `zkteco_base_url`
returns from the job immediately, without an HTTP call, so an HRM-only deployment mirrors nothing and never
fills the failed-jobs table.

The job POSTs the same contract to
`config('integration.zkteco_base_url') . '/api/v1/integration/mobile-attendance-day'` with `origin: "hrm"`
and `requestType: "self_punch"`, 10 s timeout, 3 tries (backoff 10 s / 60 s / 300 s). The base URL defaults
to the ZKTeco host (`INTEGRATION_ZKTECO_BASE_URL`, default `https://attendance.ciphercall.dev`). An
`Authorization: Bearer` header is added **only when** `INTEGRATION_SERVICE_TOKEN` is configured: the token is
optional, and the ZKTeco receiver ignores it either way.

On `2xx` it stamps `new_attendance_requests.mirrored_at` through the query builder (`toBase()`), so
`updated_at` is not bumped and the sweep does not re-send a day that just landed. On a rejected or
unreachable call it logs a warning, re-throws so the backoff applies, and leaves `mirrored_at` alone —
`null` (never mirrored) or older than `updated_at` (changed since the last mirror) is what the sweep picks
up.

`new_attendance_requests.mirrored_at` is the per-day watermark, and the sweep re-sends every `self_punch`
day that was never mirrored or changed after its last mirror (`mirrored_at < updated_at`):

```
php artisan mobile-attendance:mirror-zkteco {--days=7} {--dry-run}
```

It is scheduled every 15 minutes in `routes/console.php` with `withoutOverlapping()` (the schedule is
registered only when `INTEGRATION_ZKTECO_BASE_URL` is set), so a missed mirror (worker down, HTTP failure,
queue restart) is repaired within the quarter hour. `--dry-run` prints the rows it would queue and dispatches
nothing. The command itself prints a warning and mirrors nothing while `INTEGRATION_ZKTECO_BASE_URL` or
`INTEGRATION_SERVICE_TOKEN` is empty — it is the sweep, not the per-punch job, that requires both.


`/api/zkteco/access-events` now expands multi-line `rtlog` uploads into real per-event records instead of counting only raw upload rows.

Dashboard data source rules:

- dashboard analytics are read from parsed indexed tables, not recomputed from `zkteco_raw_logs` on every request
- `zkteco_access_events` stores parsed realtime `rtlog` rows and parsed `querydata` transaction rows
- `zkteco_device_statuses` stores parsed `rtstate` rows
- `zkteco_raw_logs` remains audit/debug storage only
- `GET /api/zkteco/raw-logs` is optimized for the dashboard and returns lightweight row metadata plus a short body preview by default
- `GET /api/zkteco/raw-logs?include_payload=1` is reserved for explicit deep inspection because it includes the full stored request payload per row
- repeated transaction snapshot uploads are deduped by stable hashes, so historical re-uploads do not inflate dashboard counts

Operational steps for existing databases:

- run `php artisan migrate`
- run `php artisan zkteco:backfill-analytics`
- new uploads will continue to parse on ingest automatically

Additional ZKTeco event rules now live in the backend:

- when realtime `rtlog` uploads stop, the server queues `DATA QUERY tablename=transaction,fielddesc=*,filter=*`
- automatic transaction snapshot polling now defaults to a short stale window and cooldown because SenseFace-style access-control devices may poll continuously while not pushing fresh credential events in realtime
- automatic `DATA QUERY tablename=user` polling is disabled by default, so dashboard raw logs are not continually refreshed by background user-table sync traffic
- the backend still queues explicit user snapshots after user push/delete reconciliation events, or when `ZKTECO_AUTO_QUEUE_USER_QUERIES=true` is enabled on purpose
- `querydata` transaction rows use ZKTeco transaction fields such as `verified`, `eventtype`, `inoutstate`, `doorid`, and `time_second`
- `time_second` is decoded against the device epoch `1999-07-07 00:00:00`
- face events from transaction snapshots now render correctly as `verify_type=15` / `Face`
- attendance classification uses these normalized fields:
  - `verifytype`: `0=password`, `1=fingerprint`, `2=card`, `15=face`
  - `inoutstatus`: `0=entry`, `1=exit`, `2=n/a`
  - `event`: `0..49=access`, `50..99=alarm`, `100..199=door`, `200..255=system`

Operational conclusion after the March 8, 2026 cross-check:

- the attendance workflow now accepts only attendance-eligible credential access events from `A&C PUSH`
- recent raw traffic no longer implies recent attendance activity; user syncs, command polls, heartbeats, and status uploads are intentionally separated
- the dashboard loading path is no longer tied to reparsing large raw rows on every request

## `get-my-info` extension

`GET /api/v1/get-my-info` now includes:

- `user.face_registration` (decoded mobile payload)
- `user.biometric_preferences` (`{login: {face, fingerprint}, checkin: {face, fingerprint}}`, defaults `false`)
- `user.biometric_credentials` (active credentials only, public-key-free payload; `mobileBiometricPrefs` itself is not echoed)
- `user.employee_id` using `employees.emp_id` when available
- flattened `user.designation`, `user.department`, `user.sector`, `user.joiningDate`, and `user.phone`
- `user.current_facility` loaded from the latest approved `employee_facilities` row
- flattened `user.shift_start_time`, `user.shift_end_time`, `user.shift_name` from `current_facility.shift` (`shifts.startTime` / `endTime` / `shiftName`). All three are **null** when the employee has no approved facility or the facility has no `shiftId` — the app is contractually required to fail open in that case, so a missing HR record never locks anyone out of check-in
- `user.name` normalized to the employee full name when employee data exists
- existing `user.roles2` / permissions (unchanged; used by the web header for role subtitle)

This lets app sessions hydrate face templates immediately after login and app bootstrap.

**Web header:** frontend shows `user.name` (employee full name) with RBAC role name(s) from `roles2[].roleName` beneath it (falls back to `designation` if no roles). The Android app continues to use its own profile UI and ignores `roles2`.

**Do not rename or remove** mobile-consumed keys: `name`, `designation`, `employee_id` / `employeeId` / nested `employee.id`, `face_registration`, sector/department/phone/joiningDate, and `shift_start_time` / `shift_end_time` / `shift_name`.

## Leave and leave-stock employee scope (web + mobile)

Shared APIs (`GET /api/v1/leaves`, `GET /api/v1/new-leave-stocks`) use `EnforcesMobileEmployeeScope`:

- **Non-HR employees:** always scoped to their own `employeeId`; requesting another id returns 403.
- **HR / admin / sector manager + explicit `employeeId`:** filter to that employee. `Attandance_App` always sends `employeeId` on leave balance, history, and apply, so mobile self-service is unchanged (including admins using the app).
- **HR / admin + empty / missing `employeeId`:** no employee filter (web leave / leave-stock index default). Sector filter still applies for non–super-admin managers.

Mobile never treats empty `employeeId` as “my leaves”; empty-filter behavior is the web admin list path only.

### Mobile leave-balance response (`Attandance_App`)

`GET /api/v1/new-leave-stocks` serves two request signatures:

- **Mobile app:** requests with `employeeId` and none of `page` / `newLeaveYearId` / `newLeaveTypeId` / `from` / `to` / `lastUpdated` (the app sends only `employeeId` + `limit`) receive a single synthesized row: `newLeaveType.leaveName` = `Total leave`, `balance` = the employee's `employee_facilities.tLeave` — the same number the HRM employee-facility page shows and leave approvals decrement — with `earned` = `tLeave` and `used` / `adjusted` = `0` as placeholders. A missing facility row or blank `tLeave` returns an empty `data` list.
- **Web leave-stock index (`frontend`):** requests include `page` (plus year/type filters) and keep the original paginated stock-ledger response unchanged.

Earned/Used counts on the mobile branch are deliberate placeholders (client decision, 2026-10-15) so the installed app shows the facility-page leave count without an app rebuild.

## HR onboarding (Add User page)

`frontend` `/add-user` creates a web account and optionally grants the Android app
from one form. Backend pieces:

| Piece | Detail |
| --- | --- |
| `users.mobileAppAccess` | boolean, default `true`; existing rows were backfilled to `1`. Only an explicit `0` blocks the app. |
| `users.initialPasswordEnc` / `initialPasswordSetAt` | the password issued by HR, stored with `Crypt::encryptString()` so the credentials popup can be re-printed later. Never the login hash. |
| `POST /api/v1/onboard-user` | validates name/email/employee, rejects an employee already linked to another account, creates the user + `user_has_roles`, returns credentials. Permission `user.create`. |
| `GET /api/v1/onboard-user/options` | resolved default role, employee ids already linked, app version, APK download block. |
| `GET /api/v1/onboard-user/{userId}/credentials` | same credential payload for re-printing; `password` is `null` when the account was created elsewhere. |
| `config/hrm_mobile.php` | `default_role_name` (default `apps User`, overridable with `HRM_MOBILE_DEFAULT_ROLE_NAME`), app version, and the two APK release URLs. |
| `GET /app/attendance/{abi}` | public, no JWT: `arm64` / `armv7` (aliases `arm64-v8a`, `armeabi-v7a`) → `302` to the configured release asset. QR codes encode this route, so printed sheets survive new APK releases. Update only the config URLs on a publish. |

`POST /api/v1/a/login` now returns `403 Mobile app access is disabled for this account.` when
`mobileAppAccess` is `0`. Existing accounts are unaffected (backfilled to `1`).

Default role: resolved by `HRM_MOBILE_DEFAULT_ROLE_ID` first, else a case-insensitive name match over
`roles.roleName`. The role supplies the permissions the app reads from `get-my-info`; without a role the
account can sign in but the app shows no modules (the credentials payload includes a warning).

