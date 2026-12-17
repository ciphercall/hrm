# SMS Sending

The HRM project can send bulk SMS to three recipient groups and keeps a permanent log of every
message it attempts:

| Recipient group | Owning system | How HRM gets it |
| --- | --- | --- |
| Dealers | Sales (`sales backend`, `dealers` table) | `php artisan hrm:sync-dealers` pulls `GET /api/public/dealers` into `sms_dealers` |
| Vendors | SCM (`scm backend`, `vendors` table) | `php artisan hrm:sync-vendors` pulls `GET /api/v2/public/vendors` into `sms_vendors` |
| Employees | HRM (`employees` + `employee_facilities`) | used directly, no mirror |

Dealers and vendors are read-only mirrors: HRM never writes back, and the owner system stays the
source of truth. Employees are filtered to `status in (approved, Approved)` with a non-empty
`phone_number`.

Cross-project contracts live in:
- `sales-backend/docs/DEALER_SYNC_TO_HRM.md` (dealer payload)
- `scm backend/docs/PUBLIC_VENDOR_SYNC_EXPORT.md` (vendor payload)

## SMS gateway

The gateway is not configured in `.env`. It is a single row in the `sms` table, edited from the
frontend at **Settings → SMS** (`SmsController`, `Sms` model). HRM reads the newest row
(`Sms::latest()->first()`) and sends:

```
GET {sms.url}?api_key={sms.apiKey}&type={sms.type|text}&contacts=8801XXXXXXXXX&senderid={sms.senderId}&msg={message}
```

This matches the MRAM bulk-SMS contract already used by the `demo` project. Everything is
routed through `App\Services\Sms\SmsGatewayService`, so a provider change is a one-file change:

- `normalizePhone()` accepts `01XXXXXXXXX`, `1XXXXXXXXX`, `8801XXXXXXXXX` and `+8801…`, and returns
  `8801XXXXXXXXX` or `null`.
- `segments()` counts 160-character parts.
- `send()` applies `SMS_GATEWAY_TIMEOUT` / `SMS_GATEWAY_RETRY` and records the provider body.

If the `sms` table has no usable row (missing `url`, `apiKey` or `senderId`), sending returns
**422** with a pointer to Settings → SMS. The page also shows a warning banner based on
`meta.gatewayConfigured`.

### Dry-run mode

`SMS_DRY_RUN` (config `sms_send.dry_run`, default **true**) makes `send()` a no-op: nothing is
delivered, but `sms_messages` rows are still created with `status = dry_run`. Use it for local
verification and for training environments. Set `SMS_DRY_RUN=false` only where real SMS traffic is
intended.

## Tables

### `sms_dealers` (mirror of sales `dealers`)

`id`, `sourceId` (unique, = sales `dealers.id`), `dealerCode`, `tradeName`, `tradeNameBn`,
`contactPerson`, `phone`, `alterPhone`, `email`, `address`, `dealerGroup`, `dealerType`, `zoneId`,
`zoneName`, `districtId`, `districtName`, `status`, `syncedAt`, timestamps, `deletedAt`.

### `sms_vendors` (mirror of SCM `vendors`)

`id`, `sourceId` (unique, = SCM `vendors.id`), `vendorCode`, `companyId`, `legalName`,
`displayName`, `phone`, `email`, `vendorCategory`, `vendorType`, `status`, `syncedAt`, timestamps,
`deletedAt`.

### `sms_messages` (send log)

`id`, `batchId` (one uuid per send action), `recipientType` (`dealer|vendor|employee`),
`recipientId`, `recipientName`, `recipientPhone` (normalized), `message`, `segments`, `status`
(`pending|sent|failed|skipped|dry_run`), `providerStatus`, `providerResponse`, `errorMessage`,
`attempts`, `sentBy` (users.id), `sentAt`, timestamps.

One row per recipient, written before the gateway call (`pending`) and updated with the result
after it, so a crash mid-batch still leaves evidence of what was attempted.

## Sync semantics

- Upsert key is the upstream `id` (`sourceId`). Re-running a sync is idempotent; unchanged rows are
  not rewritten except `syncedAt`.
- Soft-deleted local rows are restored when they reappear upstream.
- Rows absent from an upstream response are soft-deleted **only after a complete successful pass**.
  If the upstream call fails, the service logs a warning, returns `ok = false` with zeroed counts,
  and leaves local data untouched. The command exits 0 either way; check the printed `Status` row /
  the `ok` flag.
- `--dry-run` reports would-be created/updated/deleted counts without writing.
- The vendor endpoint returns only `status='active'` vendors and is capped at 5000 rows per call —
  see the SCM doc before raising the vendor count.

Scheduled jobs (`app/Console/Kernel.php`), only when `CROSS_PROJECT_SYNC_ENABLED` is true:

| Time | Command |
| --- | --- |
| 01:20 | `hrm:sync-dealers` |
| 01:35 | `hrm:sync-vendors` |

The `scheduler` service in `hrm_deployment` runs `artisan schedule:work`, so nothing else is needed
in production. Run them manually after a deploy: `php artisan hrm:sync-dealers` /
`php artisan hrm:sync-vendors`.

## API (all JWT, `/api/v1/sms-send*`)

`routes/api.php`, inside the `v1` + `jwt.verify` group. Permissions: `smsSend.read` for reads,
`smsSend.create` for writes. `users.isAdmin` / `users.isSuperAdmin` bypass both. The permission
names are inserted by migration `2026_11_04_000004_seed_sms_send_permissions`; attach them to roles
with the existing role-permission endpoints. (The Spatie-based `RolePermissionSeeder` does not match
the custom `permissions(id, name)` schema — do not extend it for this feature.)

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/v1/sms-send` | Paged send log. Params: `type`, `status`, `search`, `fromDate`, `toDate`, `batchId`, `page`, `limit` (default 50, max 200). Returns `{data, message, meta{total,current_page,last_page,per_page}, summary{sent,failed,skipped,dry_run}}` |
| POST | `/api/v1/sms-send` | Send a batch. Body: `{message, recipients:[{type,id}]}` (max `SMS_SEND_MAX_RECIPIENTS`, default 200). Returns **201** `{data{batchId,total,sent,failed,skipped,dryRun}, rows[]}`; **422** when the gateway is unconfigured or the batch is too large |
| GET | `/api/v1/sms-send/meta` | `{data{dealers,vendors,employees,dealersSyncedAt,vendorsSyncedAt,gatewayConfigured,dryRun}}` |
| GET | `/api/v1/sms-send/recipients` | Picker options. `type` required (`dealer|vendor|employee`); `search`, `page`, `limit` (max 500), `dealerGroup`, `zoneId`, `vendorCategory`, `sectorId`, `departmentId`. Returns `{data[{id,type,name,phone,subtitle,meta}], meta}` |
| POST | `/api/v1/sms-send/sync` | `{type: dealers|vendors|all}` — runs the same services as the commands |
| POST | `/api/v1/sms-send/{id}/retry` | Re-send one `failed`/`skipped` row; bumps `attempts` |

`sender` (user name) is eager-loaded on read responses. `recipientPhone` is stored normalized, so
the log is the audit trail of what the gateway actually received.

## Permissions

| Permission | Grants |
| --- | --- |
| `smsSend.read` | Page access, log grid, recipient pickers, meta |
| `smsSend.create` | Send, sync, retry |

Frontend keys: `src/constant/permissions.js` → `smsSend.read` / `smsSend.create`; nav entry
**Settings → SMS Sending** (`/sms-send`).

## Environment keys

Add to the deployment env (`hrm_deployment/docker/.env`) and rebuild the image/config cache when
values change (`RUN_CONFIG_CACHE=true` bakes `config:cache`).

| Key | Default | Meaning |
| --- | --- | --- |
| `SMS_DRY_RUN` | `true` | Log without delivering |
| `SMS_GATEWAY_TIMEOUT` | `15` | Per-message HTTP timeout (seconds) |
| `SMS_GATEWAY_RETRY` | `2` | Retries per message |
| `SMS_GATEWAY_RETRY_DELAY` | `200` | Retry backoff (ms) |
| `SMS_SEND_CHUNK` | `25` | Messages per chunk; a short pause is inserted between chunks |
| `SMS_SEND_MAX_RECIPIENTS` | `200` | Hard cap per request (must match `SmsSendRequest`) |
| `CROSS_PROJECT_SYNC_ENABLED` | `true` | Master switch for the scheduled syncs |
| `SALES_API_BASE_URL` | `https://sales.ciphercall.dev` | Sales API root. Inside Docker, the local stack is `http://host.docker.internal:8026` |
| `SALES_API_TIMEOUT` | `30` | Dealer pull timeout |
| `SALES_API_TOKEN` | — | Optional bearer token (currently unused by the sales endpoint) |
| `SCM_API_BASE_URL` | `https://scm.ciphercall.dev` | SCM API root. Inside Docker, the local stack is `http://host.docker.internal:8090` |
| `SCM_API_TIMEOUT` | `30` | Vendor pull timeout |
| `SCM_API_TOKEN` | — | Optional bearer token (public vendor endpoint needs none) |

## Operations

```bash
php artisan migrate --force
php artisan route:clear && php artisan route:cache   # only if the deployment caches routes
php artisan hrm:sync-dealers
php artisan hrm:sync-vendors
```

Failure modes worth remembering:

- **No recipients returned** → run the syncs; check `SALES_API_BASE_URL` / `SCM_API_BASE_URL` inside
  the `api` container (`docker compose exec api php artisan tinker`).
- **`sms_messages.status = skipped`** → recipient had no valid BD mobile number; the row keeps the
  reason in `errorMessage`.
- **Everything `dry_run`** → `SMS_DRY_RUN` is still true.
- **422 "gateway is not configured"** → create/update the row on Settings → SMS.
