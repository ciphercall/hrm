# PCNS frontend (HRM)

The bell, inbox page and rule editor are driven by `/api/v1/pcns/*` on the HRM backend
(`pphl_erp`), which proxies to the isolated PCNS Hub with a short-lived user token. The browser never
sees the Hub service secret.

`VITE_PCNS_ENABLED=true` switches the UI from the static demo provider to the live provider. When it
is unset or `false` the bell and inbox show the static demo rows with a **Demo** badge and make no
inbox API calls.

## Files

| Path | Purpose |
|---|---|
| `src/pcns/normalize.js` | Pure helpers (no imports): `{en,bn}` localisation, English preference with Bangla fallback, id validation, `safePath`, `eventSuffix`, `isNumericId` |
| `src/services/NotificationService.js` | API client for `/api/v1/pcns` (context, inbox, unread-count, `{id}/read`, read-all, resolve, socket-token, socket-authorize, rules + preview) and `inboxItem()` normalizer |
| `src/hooks/useFrontendNotifications.js` | `NotificationProvider` (live Remote provider or Demo provider) + `useFrontendNotifications()` context |
| `src/hooks/useDemoNotifications.js` | Static demo inbox (local read state) for the HRM events; app-code prefix `hrm` |
| `src/pcns/socket.js` | Dependency-free Pusher-protocol Reverb client (`ws://localhost` local, `wss://` prod) with backoff + watchdog |
| `src/pcns/Item.jsx` | Notification row (icon, title/body, priority, time, unread dot, mark-as-read) and `open()` click flow |
| `src/pcns/RulesPage.jsx` | `/notifications/rules` rule editor driven by `context.events` (company/sector scope, recipients, bn/en templates, preview, audit + outbox sidebar) |
| `src/pcns/pcns.css` | Icon tones, unread dot, priority pills, badge, scroll area |
| `src/components/NotificationIcon.jsx` | Event (without app prefix) → iconify icon + tone: leave.submitted / leave.approved / leave.rejected / employee.document_expiring / payroll.approved / probation.ending |
| `src/components/partials/header/Tools/Notification.jsx` | Header bell popover (latest 5, unread badge, mark all read, view all, rules link when `context.manage`) |
| `src/pages/utility/notifications.jsx` | Full inbox (All/Unread, priority filter, mark read/read-all, cursor pagination, Demo badge) |
| `tests/unit/pcns.test.mjs` | `node --test` coverage of the pure helpers |

`src/App.jsx` wraps the authenticated `Layout` route in `<NotificationProvider>` and registers
`/notifications/rules` next to `/notifications`.

## Behaviour

- **Live mode** (`VITE_PCNS_ENABLED=true`): the provider loads `/context` (for `manage`, `companies`,
  `events`), the inbox page and the unread count; it polls every 5 s until the WebSocket is connected
  and every 45 s afterwards as reconciliation, and refreshes on tab visibility, `online` and
  `inbox.changed`. Socket credentials come from `/socket-token` (`url`, `key`, `channel`, `token`,
  `user_id`) and authorization goes through `/socket-authorize`. Polling keeps working when the socket
  is disabled — realtime is only a hint.
- **Deep links**: clicking an item marks it read, then calls `GET inbox/resolve?route_key&record_id`.
  The backend re-checks record access (`Access::canView`) and returns a relative path from the Hub
  route registry; the SPA navigates only when that path passes `safePath` (starts with `/`, not `//`,
  no `..`). A 403 shows a toast ("You no longer have access to this notification.") and refreshes.
- **Demo mode** (`VITE_PCNS_ENABLED !== "true"`): static sample rows with local read state and a
  **Demo** badge; no inbox API calls.
- **Rule editor** requires `notification.manage` (non-managers see "403 · Permission required").
  Templates accept only the event's allowlisted placeholders. The company selector hides the synthetic
  `default` ref the context also returns, and the sector selector shows sectors regardless of whether
  they carry a `companyId` (HRM sectors are global).
- **No i18n** in this app: labels are English and Hub `{en, bn}` payloads render `en` first with `bn`
  as fallback (the rule editor still edits both locales).

## Links

Event links resolved by the backend:

| Event | Route |
|---|---|
| `hrm.leave.submitted` / `hrm.leave.approved` / `hrm.leave.rejected` | `/leave-details/{id}` |
| `hrm.employee.document_expiring` / `hrm.probation.ending` | `/employee-details/{id}` |
| `hrm.payroll.approved` | `/payroll-details/{id}` |

(The generalized instance uses the same paths with the `hrm_demo.` prefix.)

## Tests and build

```powershell
# pure helpers (no vitest in this app)
node --test tests/unit/pcns.test.mjs

# production build (use npx so package.json ranges are not touched)
$env:NODE_ENV='test'; npx vite build
```

## Notes

- The role and permission admin screens are DB-driven (`/api/v1/get_permissions`), so the seeded
  `notification.manage` and `*.notify` permissions show up there automatically without a static
  catalogue change.
- `src/constant/data.js` still exports the old `notifications` demo array for other pages; the header
  bell no longer reads it.


## Generalized copy (hrm/frontend)\n\nThis is the company-stripped mirror of the office HRM SPA. The backend app code is `hrm_demo`; the UI kit is identical and talks to the project's `/api/v1/pcns` proxy. `VITE_PCNS_ENABLED` is baked at build time (deploy Dockerfile defaults it to true for the demo).\n