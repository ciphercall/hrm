# Attendance integrity

Last updated: November 24, 2026

How the backend decides whether a punch is trustworthy, and what it does when it is not.
Companion to `docs/MOBILE_ANDROID_ATTENDANCE.md` (app contract) and `docs/ZKTECO_ACCESS_CONTROL.md`
(terminal protocol).

## The three sources, and what each one is allowed to do

| Source | Clock used | GPS required | Outside the shift window |
| --- | --- | --- | --- |
| Android app (`deviceType=android`) | internet time + server-side drift check; a future stamp is clamped to server time and flagged | **yes** (`lat`, `lng`, `gps_accuracy`) | **refused with 422** (recorded only when `attendance.strict_shift_window=false`) |
| ZKTeco terminal (`deviceType=zkteco`) | internet time at ingest | no | **never refused** — recorded as `lateMinutes` + `outsideWindow` |
| Correction / manual entry (`requestType=punch_correction`, `manual_attendance`) | internet time | yes (Android) | never refused; a human is fixing a record |

**Terminal punches are marked late, not rejected.** A terminal is a shared piece of hardware that a
worker may reach minutes after the window closes, and the punch is evidence that they were on site at
that time. Refusing it would delete the only record of the shift. HR therefore sees the punch in the
approval queue with `lateMinutes` and `outsideWindow` set, and decides.

`deviceType` records who wrote the row, not who read it: terminal ingestion writes `zkteco`, the Android
path writes `android`, and a day carrying both is `mixed`. A mobile day mirrored in from the ZKTeco side
(`POST /api/v1/integration/mobile-attendance-day`) is therefore `android`, or `mixed` when the row already
carried a machine type — a mirror never labels a row `zkteco`.

## Internet time, not the server clock

`App\Services\InternetTimeService` samples the HTTP `Date` header of three hosts
(`https://www.google.com`, `https://www.cloudflare.com`, `https://www.microsoft.com`) concurrently, with
a 2 s connect and total timeout. For each host:

```
t0 = microtime(true)                    # before the request
t1 = microtime(true)                    # when the response landed (Guzzle transfer time)
instant = DateHeaderEpoch + (t1 - t0)/2 # half the round trip is the one-way delay
```

The **median** instant of the successful samples wins, which throws away a single host with a wrong clock
or a slow path. The offset (`instant - microtime(true)`) is cached for
`attendance.internet_time_cache_seconds` (default 300 s) under `internet_time:offset` together with:

| Key | Meaning |
| --- | --- |
| `offset` | internet epoch minus `microtime(true)` |
| `source` | contributing hosts, e.g. `google,cloudflare,microsoft` (null on the fallback) |
| `sample_count` | how many `Date` headers contributed |
| `spread_ms` | max−min of the contributing instants, in milliseconds |
| `fallback` | `true` when the server clock is standing in |
| `computed_wall_time` | when the offset was computed (health check) |

`isHealthy()` is true only for a real sample computed within the last **10 minutes**; `isFallback()` is
true while the server clock stands in. When every host is unreachable the service uses `Carbon::now()`
and caches that fallback for **60 seconds**, so a network blip retries quickly instead of trusting the
server clock for five minutes. The service never throws.

A frozen Carbon test clock (`Carbon::setTestNow`) always wins over the network, which is what keeps the
test suite deterministic and offline. Nothing in production freezes the clock.

`GET /api/v1/time` is the public, per-IP rate-limited (120/min) view of that state.

## GPS evidence

An Android punch must carry `lat`, `lng` and `gps_accuracy`:

- `lat`/`lng` missing, non-numeric, out of range, or exactly `0,0` → `422 gps_required`;
- `gps_accuracy` missing or above `max_gps_accuracy_meters` (default 100 m) → `422 gps_untrusted`;
- `gps_mocked = true` → `422 gps_untrusted`;
- `gps_timestamp` older than `max_punch_gps_age_seconds` (default 120 s) → `422 gps_untrusted`.

`POST /api/v1/mobile/attendance-requests/{id}/location` may only patch a request that belongs to the
authenticated employee, and only within **1 km** of the coordinates the punch already carries
(`422 location_mismatch` otherwise). A late fix may sharpen a location; it may not move a punch to the
office.

## Device clock drift

The app sends `client_internet_time` (and `time_source` = `internet` | `none`). When it is present:

- `abs(client_internet_time - InternetTimeService::now()) <= max_device_time_drift_seconds` (default
  120 s) → the punch continues, and the measured drift is stored in
  `new_attendance_requests.integrityFlags.device_time_drift_seconds`;
- above that → a `time_drift` row is written to `mobile_integrity_events` and the punch is refused with
  `422 {"success": false, "message": "device_time_untrusted"}`.

A shifted phone clock is the classic way to make a late punch look early, so the punch time itself is
always taken from the server side (`InternetTimeService::now()`), never from `requestedInTime` —
`requestedInTime` is only validated as `date` and is kept for display and correction flows.

This refusal is unchanged and still in force. Clamping a future event time (below) does not replace it:
the clamp moves a punch instant back to server time, while a `client_internet_time` further than
`max_device_time_drift_seconds` from server time is still `422 device_time_untrusted`.

## A future-dated self punch is clamped, not refused

A `self_punch` stamped more than `attendance.max_future_skew_seconds` (default **120 s**) ahead of server
time is **not** refused any more. A phone whose clock runs fast would otherwise lose a punch that really
happened, and the punch is the only evidence there is. Instead the server:

1. moves the event time (and with it the derived `attDate`) back to `InternetTimeService::now()`;
2. keeps the claimed instant beside the corrected one in
   `new_attendance_requests.integrityFlags.punch_time_clamped = {"submitted": "...", "effective": "..."}`;
3. answers `201` with `effective.timeAdjusted = true` and
   `warning = "punch_time_clamped_to_server_time"`, so the app can tell the employee the time was adjusted.

The escape hatch stays narrow: only a *future* stamp is corrected. A stamp two or more calendar days back,
or older than `max_punch_age_minutes` (default **720**), is still `422 backdated_punch` — that is a replay,
not a clock problem. A backdated stamp inside `max_punch_age_minutes` is accepted as before and merged into
the day it belongs to. The stored row is what HR and payroll read, so no verdict is ever taken from the
phone.

`punch_time_clamped` is additive: `integrityFlags` is merged key by key across punches on the same day, so
a clamped morning punch stays visible after a normal evening check-out.

## Shift window

`App\Services\ShiftWindowService::evaluate($employeeId, $direction, Carbon $at)` returns
`state` ∈ `open | before | late | after | no_shift`, the resolved shift
(`id`, `name`, `start_time`, `end_time`, `sector_id`), the `deadline` (ISO 8601), `late_minutes` and the
`grace_minutes` used.

- `in`: deadline = shift start + `checkin_grace_minutes` (15);
- `out`: deadline = shift end + `checkout_grace_minutes` (15); an early check-out is `open`, not `before`;
- `after` = more than 4 hours past the shift end;
- a deadline more than 12 hours ahead belongs to yesterday, so a night shift measured after midnight is
  compared with the shift that actually started the evening before;
- `no_shift` (no approved facility, no shift, no start time) **fails open** for the app and is recorded
  instead of enforced.

Only `requestType=self_punch` is gated, and only for Android. Terminal punches are evaluated at ingest
against internet time and the verdict is written onto the request.

## Integrity events

`mobile_integrity_events` is an append-only log:

| Column | Notes |
| --- | --- |
| `id` | primary key |
| `employeeId` | nullable, indexed (an unlinked device can still report) |
| `deviceIdentifier` | indexed, `varchar(150)` |
| `type` | `gps_mock`, `mock_location_app`, `time_drift`, `clock_jump`, `implausible_jump` |
| `detail` | free-form JSON (the app's own context; the server adds `device_name`, `user_id`) |
| `clientInternetTime`, `deviceTime` | what the phone claimed |
| `ip` | reporting IP, `varchar(45)` |

`POST /api/v1/mobile/integrity-events` (JWT, `throttle:30,1`) accepts
`{type, detail?, deviceIdentifier, deviceName?, clientInternetTime?, deviceTime?}` and answers
`{success: true, id, recorded_at}`. When a `new_attendance_devices` row exists for the
`deviceIdentifier`, its `meta` JSON is merged with `integrityFlaggedAt` — every other key (registry
source, ignore reasons, replacements) is preserved, so the SPA can still show the device normally and
flag it as suspect.

An unknown `type` is a `422`: the list is closed on purpose, so a new signal is a deliberate decision
rather than a typo that silently disappears.

## Columns added to `new_attendance_requests`

| Column | Type | Meaning |
| --- | --- | --- |
| `lateMinutes` | int, nullable | whole minutes past the deadline; `0` when inside the window or when there is no shift |
| `outsideWindow` | boolean, default `false` | the punch landed outside the window (late/after) |
| `timeSource` | varchar(20), nullable | `internet` (Android with a verified client time) or `terminal` (ZKTeco) |
| `gpsAccuracyMeters` | decimal(8,2), nullable | accuracy of the stored fix |
| `integrityFlags` | json, nullable | `shift_state`, `gps_mocked`, `time_source`, `device_time_drift_seconds`, `punch_time_clamped` (only after a clamped future stamp) |
| `mirrored_at` | timestamp, nullable, indexed | last successful sync of the day with the ZKTeco backend, in either direction; written through the query builder so `updated_at` does not move; `null` (never synced) or `mirrored_at < updated_at` (changed since the last sync) is what `mobile-attendance:mirror-zkteco` sweeps up |

`lateMinutes` and `outsideWindow` are **sticky**: a later punch merged into the same daily row never
clears an earlier late verdict. `timeSource` and `integrityFlags` keep the first non-empty value / merge
keys, so a ZKTeco daily span that starts in the window and ends after it stays flagged.

All five integrity fields are serialised on `GET /mobile/attendance-requests`, on the `POST
/mobile/attendance-requests` response, and in the SPA payloads (`GET /attendance-requests`,
`/attendance-requests/{id}`, supervisor and HR decisions). `mirrored_at` is internal to the mirror and is
not serialised.

## Configuration

`config/attendance.php` (all overridable with env vars):

| Key | Env | Default |
| --- | --- | --- |
| `checkin_grace_minutes` | `ATTENDANCE_CHECKIN_GRACE_MINUTES` | 15 |
| `checkout_grace_minutes` | `ATTENDANCE_CHECKOUT_GRACE_MINUTES` | 15 |
| `max_gps_accuracy_meters` | `ATTENDANCE_MAX_GPS_ACCURACY_METERS` | 100 |
| `max_punch_gps_age_seconds` | `ATTENDANCE_MAX_PUNCH_GPS_AGE_SECONDS` | 120 |
| `max_device_time_drift_seconds` | `ATTENDANCE_MAX_DEVICE_TIME_DRIFT_SECONDS` | 120 |
| `strict_shift_window` | `ATTENDANCE_STRICT_SHIFT_WINDOW` | true |
| `internet_time_cache_seconds` | `ATTENDANCE_INTERNET_TIME_CACHE_SECONDS` | 300 |

`strict_shift_window=false` downgrades an outside-window Android punch from a 422 to a logged, recorded
punch (`lateMinutes` / `outsideWindow` still set). It never affects terminal punches, which are never
refused.

## Tests

- `tests/Feature/AttendanceShiftWindowTest.php` — both directions gated for Android, terminal punches
  accepted and marked, terminal punch inside the window not marked, no-shift behaviour, shift-window
  endpoint shape.
- `tests/Feature/AttendanceGpsRequirementTest.php` — missing / `0,0` coordinates, missing or coarse
  accuracy, mocked and stale fixes, and a valid payload.
- `tests/Feature/InternetTimeServiceTest.php` — median, half-round-trip compensation, all-host failure
  fallback, cache reuse, frozen test clock.
- `tests/Feature/MobileIntegrityEventTest.php` — event storage, device meta flagging, unknown type.
- `tests/Feature/MobileCheckInWindowTest.php`, `tests/Feature/MobileBiometricPunchTest.php` — the
  existing punch suites, updated for the mandatory GPS payload.

All of them use `DatabaseTransactions`. Never `RefreshDatabase`: these tests run against the real
development database and must not wipe it.
