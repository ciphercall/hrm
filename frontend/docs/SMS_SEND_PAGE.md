# SMS sending page (`/sms-send`)

Batch SMS screen: pick dealers, vendors or employees, compose one message, preview it per recipient and send it. The history table below the board is the delivery log.

- Route: `/sms-send` (relative path inside the `Layout` route) → `src/App.jsx` lazy const `SMSSend` → `src/pages/sms-send/SMSSend.jsx`
- Navigation: Settings group → `SMS Sending` (`src/constant/data.js`), permission `smsSend.read`
- Service: `src/services/SMSSendService.js` (extends `ServiceBase`, JWT through the shared axios interceptors)
- Pure helpers: `src/pages/sms-send/smsSendFields.js`

## Page anatomy

1. **Page head** — eyebrow `SMS CENTER`, `h1` `SMS SENDING`, subtitle, then the action set (guarded by `Renderer` + `smsSend.create`):
   - `Sync dealers & vendors` (secondary) → confirm → `POST /api/v1/sms-send/sync` with `{type:"all"}`;
   - `Send SMS` (primary) → the send flow, labelled `Record dry-run batch` while `meta.dryRun` is true.
2. **Notes** — a persistent `Dry run — messages are logged, not delivered.` strip when `meta.dryRun`, and a warning strip when `meta.gatewayConfigured === false`.
3. **Board** — `div.sms-send-board`: two columns (`minmax(0,1fr) 380px`, `gap: 24px`, `align-items: start`):
   - **Panel 1 — Recipients** (`SmsRecipientPicker`): segmented `Dealers / Vendors / Employees` switch with counts from `GET /meta`, a debounced (350 ms) server search, a searchable multi-select (`react-select`, `isMulti`, `menuPortalTarget={document.body}`, portal `z-index: 9999`), `Select all N matching` (up to 500 ids) and removable name + phone chips with a per-type counter.
   - **Panel 2 — Compose message** (`SmsComposer`): `<textarea class="employee-form-field">`, live `N characters · M segment(s)`, `{name}` / `{code}` / `{phone}` placeholder buttons that insert at the caret, and an English/বাংলা toggle that only changes the preview hint. The send button area is rendered by the page (footer bar + page head).
   - **Panel 3 — Batch preview** (`SmsPreviewPanel`, sticky `top: 16px`): recipient total, per-type breakdown chips, invalid BD phone warnings (count + names), segment × recipient estimate, WhatsApp-style bubbles for the first three recipients with placeholders substituted, plus the dealer/vendor sync timestamps.
4. **History** — `GlobalFilters` (recipient type, status, from/to date, search) + `SmsHistoryTable` (`GlobalTable` with server pagination `30/50/100`, expandable rows for the full message, provider response, error, attempts, batch id and sent-at, `ExportCSV` of the current page, and a per-row `Retry` inside `Renderer permissions={[permissions.smsSend.create]}`).

Reading order is left column top → bottom, right column in parallel, then the history table. A failed batch or a 422 (gateway missing, >200 recipients) is shown in an `.employee-error` above the send button and as a toast.

## Send flow

1. Guard: message is not blank and at least one recipient is selected.
2. `createAppAlert()` (SweetAlert2) confirm naming the recipient count and segments per message.
3. `POST /api/v1/sms-send` with `{message, recipients: [{type, id}]}`.
4. `toast.success("SMS queued to N recipients")`, clear the selection, reload the history (`page` back to 1).

## Endpoints

| Method | Path                               | Used by                          |
| ------ | ---------------------------------- | -------------------------------- |
| GET    | `/api/v1/sms-send/meta`            | counts, `dryRun`, sync timestamps |
| GET    | `/api/v1/sms-send/recipients`      | picker list + `Select all N`     |
| POST   | `/api/v1/sms-send`                 | send a batch                     |
| GET    | `/api/v1/sms-send`                 | history + `summary` counters     |
| POST   | `/api/v1/sms-send/sync`            | dealer/vendor sync               |
| POST   | `/api/v1/sms-send/{id}/retry`      | row retry                        |

`getRecipients`, `getHistory` take a second `config` argument so the page and the picker can pass an `AbortController` signal and drop stale responses.

## Permissions

| Permission      | Gates                                        |
| --------------- | -------------------------------------------- |
| `smsSend.read`  | navigation entry and page access             |
| `smsSend.create`| send, sync, retry (all inside `Renderer`)    |

## Tests

```powershell
node --test tests/smsSendFields.test.mjs
```

`tests/smsSendFields.test.mjs` pins `normalizeBdPhone` (11-digit `01…`, 13-digit `8801…`, `+880…`, invalid input), `segmentCount` (0/160/161/900 characters and emoji counted by code point), `renderPreview` (substitution, missing values) and `statusLabel` / `statusTone` / `recipientTypeLabel`.

## Styling rules

- Everything in `src/pages/sms-send/SMSSend.css` is namespaced `sms-send-*`; no Tailwind `@apply`, plain CSS only.
- The page never sets a page background — the layout supplies it. Panels reuse the `FormSurface.css` gradient (`rgba(240,253,250,.55)`, 60%, `rgba(238,242,255,.45)`) with a matching `.dark` gradient.
- Brand tokens are the attendance/SMS teal (`#0f766e`, `#0d9488`, `#ccfbf1`, `#99f6e4`) over the `Employees.css` slate ramp, exposed as `--sms-*` custom properties on `.sms-send-page`; the react-select menu is portaled outside that scope, so its colors keep literal fallbacks.
- Every colored rule has a `.dark` counterpart; the status badge reuses the `global-table-status` data-status tones so history rows look like the other ERP tables.
- Board collapses to one column at `1100px` with the preview `position: static`, then tightens at `900px` and `640px`; `@media (prefers-reduced-motion: reduce)` disables the panel/segment/badge transitions.
- All panels render an empty state when the API returns empty arrays (no recipients, no history, no matching options).
