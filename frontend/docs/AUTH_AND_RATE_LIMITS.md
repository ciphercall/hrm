# Auth session and rate-limit handling

## ERP client (`ServiceBase.js`)

- Shared `erpAxios` instance with response interceptors.
- **401**: one shared `POST /api/v1/refresh`, then retry the original request; on failure clear session and redirect to login.
- **429**: toast with optional `Retry-After`; **never** clears the session.
- Login seeds `token`, `loginTime`, and `lastActivityTime`. Logout clears all of those plus `user`.

## Session / kickouts (`AuthService` + `Layout`)

- Inactivity limit remains **60 minutes** based on `lastActivityTime`.
- JWT expiry is mitigated by proactive refresh (about every minute while Layout is active, and when `exp` is within 5 minutes).
- Activity listeners are attached once (no per-mount listener leak).

## Polling / load

- Attendance devices/requests poll every **30s** and skip ticks while a 429 cooldown is active.
- ZKTeco dashboard pauses auto-refresh after 429.
- Register-user employee search is **debounced 300ms**; command-status poll stops on 429.
- Dashboard `getSectorEmpcount` is de-duplicated with a short in-flight/TTL cache (group chart + donut share one request).

See also backend `backend/docs/AUTH_AND_RATE_LIMITS.md`.
