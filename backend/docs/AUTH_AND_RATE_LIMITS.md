# Auth, JWT refresh, and API rate limits

## Problem this addresses

Production users of `` (Vercel SPA) and the Flutter attendance app (`Attandance_App`) intermittently saw HTTP **429 Too Many Requests** from `https://hrm.ciphercall.dev`, and some users were forced back to login. Symptoms affected **some** users (often geo-tracking mobile users), not the whole office at once.

## Rate limiting (Laravel)

Configured in `app/Providers/RouteServiceProvider.php`:

| Limiter | Limit | Key |
|---------|-------|-----|
| `api` (all `/api/*`) | **180 / minute** | JWT `sub` from Bearer token when present; otherwise client IP |
| `login` (`POST /api/v1/a/login`) | **30 / minute** | Client IP |

`throttle:api` runs before `jwt.verify`, so the limiter decodes the JWT payload (without verifying) only to obtain `sub` for the bucket key. One user’s authenticated traffic no longer exhausts a shared IP budget used by login and other clients.

`TrustProxies` uses `$proxies = '*'` so `$request->ip()` reflects `X-Forwarded-For` behind Namecheap’s reverse proxy.

Optional production note: if Redis is available, set `CACHE_DRIVER=redis` for more reliable rate-limit counters than the file driver.

## JWT refresh

- `POST /api/v1/refresh` is **outside** the `jwt.verify` middleware group so expired access tokens can still refresh within `JWT_REFRESH_TTL`.
- Login and refresh responses include `expires_in` (seconds), derived from `config('jwt.ttl')`.
- Recommended production env (explicit): `JWT_TTL`, `JWT_REFRESH_TTL`.

## Activity logging

`App\Helpers\LogActivity::addToLog($subject, $userId = null)` writes the audit row. It resolves the actor as
the explicit `$userId`, otherwise the authenticated user, otherwise `NULL` — it never writes a placeholder
string, so `log_activities.user_id` stays an integer or `NULL` (the column is nullable; migration
`2026_11_16_000000_make_log_activities_user_id_nullable` re-asserts that on MySQL).

A failed log write is reported to `storage/logs/laravel.log` and swallowed, so an unavailable audit store can
never turn a login, logout or attendance call into a 5xx. That covers the failed-credential path on
`POST /api/v1/a/login`, which logs before any token exists and therefore has no user.

`GET /api/v1/get/log/list` returns `user_id: null` and `user_name: null` for guest rows; the SPA renders those
as "Unknown user" (`frontend` `logActivityFields.js` / `activityFields.js`). No client change is
required for this behaviour.

## Clients

- **frontend** — shared axios instance refreshes once on 401, never logs out on 429, seeds activity time on login, proactive refresh near expiry.
- **Attandance_App** — single-flight refresh, profile cache for geo uploads, pauses geo HRM work on 429/logout so a hot IP cannot block the next login.

## Verification checklist

1. Authenticated requests with different Bearer tokens use separate rate-limit buckets (`X-RateLimit-*` headers).
2. Expired JWT can call `POST /api/v1/refresh` successfully (no middleware 401 before the controller).
3. Rapid `get-my-info` from one geo-enabled device does not block login for another account after logout clears geo workers.
4. Laravel 429 responses include rate-limit headers; generic WAF bodies without those headers indicate host-level limits outside this app.
