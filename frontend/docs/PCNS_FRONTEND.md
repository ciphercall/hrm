# PCNS frontend (HRM)

The bell, inbox page and rule editor are driven by `/api/v1/pcns/*` on the HRM backend
(`pphl_erp`), which serves PCNS **embedded** in the app backend — notifications live in the app's
own database (`pcns_notifications` / `pcns_events`); there is no separate Hub service, subdomain or
token proxy. Realtime is opt-in per backend: `/context` advertises it as `socket`, so the same
frontend build connects to the same-origin Reverb socket where the backend enables it and is
polling-only everywhere else. HRM runs without Reverb today (`/context` returns `socket=false`), so
the SPA polls.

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
| `src/pcns/socket.js` | Dependency-free Pusher-protocol Reverb client for the same-origin server (`ws://localhost` local, `wss://` prod) with backoff + watchdog; only connected when `context.socket` is true |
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
  `events`, `socket`), the inbox page and the unread count; it refreshes on tab visibility, `online`
  and `inbox.changed`.
  - `context.socket === true` (backend advertises the embedded Reverb socket):
    `connectNotifications()` opens the same-origin WebSocket with `/socket-token` credentials
    (`url`, `key`, `channel`, `token`, `user_id`) and authorization through `/socket-authorize`;
    polling runs every 5 s until the socket is connected, then every 45 s as reconciliation (45 s
    while the tab is hidden).
  - `context.socket !== true` (no Reverb configured on the backend — HRM today): the socket is never
    opened and `/socket-token` is not called; the provider polls every 15 s in the foreground and
    60 s while the tab is hidden. Failures back off exponentially (up to 16×).
- **Deep links**: clicking an item marks it read, then calls `GET inbox/resolve?route_key&record_id`.
  The backend re-checks record access (`Access::canView`) and returns a relative path from its local
  route registry; the SPA navigates only when that path passes `safePath` (starts with `/`, not `//`,
  no `..`). A 403 shows a toast ("You no longer have access to this notification.") and refreshes.
- **Demo mode** (`VITE_PCNS_ENABLED !== "true"`): static sample rows with local read state and a
  **Demo** badge; no inbox API calls.
- **Rule editor** requires `notification.manage` (non-managers see "403 · Permission required").
  Templates accept only the event's allowlisted placeholders. The company selector hides the synthetic
  `default` ref the context also returns, and the sector selector shows sectors regardless of whether
  they carry a `companyId` (HRM sectors are global).
- **No i18n** in this app: labels are English and PCNS `{en, bn}` payloads render `en` first with
  `bn` as fallback (the rule editor still edits both locales).

## Links

Event links resolved by the backend's local route registry:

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