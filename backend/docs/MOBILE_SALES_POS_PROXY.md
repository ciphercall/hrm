# Mobile sales & POS access control (HRM ↔ sales)

How the attendance mobile app decides who may see sales orders, POS orders,
POS challan and POS invoice — and how a depot in-charge's view is limited to his
own depot.

## Why it goes through HRM

The phone authenticates against HRM only (`/api/v1/a/login`). It has no sales
account, and until this change every sales screen was backed by guard-free
endpoints on the sales host:

```
GET https://sales.ciphercall.dev/api/public/feed-orders/pos
GET https://sales.ciphercall.dev/api/sales-person-sales/{id}
```

Anyone holding the app could read any depot's sales. There was nothing to attach
a role or permission to.

Those endpoints are still live for already-installed builds (a prod-channel app
cannot be forced to update), but the app no longer calls them. Every sales
request now goes to HRM, which:

1. verifies the caller's JWT and the `permission:` guard on the route;
2. derives the caller's **sales scope** from the HR database;
3. calls the sales app's token-guarded `/api/integration/*` endpoints with that
   scope as explicit parameters;
4. returns the same JSON shape the app already parses.

The sales app trusts that token, not the phone, so a modified app cannot widen
its own view.

## Permissions

Seeded by `2026_12_03_000002_seed_sales_mobile_permissions`:

| Permission | Gates |
| --- | --- |
| `salesOrder.read` | Sales report, sales-person picker |
| `salesOrder.create` | Post booking |
| `posOrder.read` | POS orders, POS invoice, POS challan, receipt printing |

A permission alone is not enough — the caller also needs a scope. The Sales
info tile appears when the user holds *any* of the three, so a booking-only user
keeps the button while the report and POS blocks stay hidden.

## Scope

`App\Services\Mobile\MobileSalesScopeService` resolves the user to one mode:

| Mode | Who | Sees |
| --- | --- | --- |
| `admin` | `isAdmin` / `isSuperAdmin` | every depot, every sales person |
| `depot_in_charge` | holds the `Depot In-Charge` role | every sale whose **order depot** is one of his depots |
| `sales_person` | employee flagged `isSalesPerson` | only sales where he is the sales person, across all depots |
| `none` | anyone else | 403 |

Two decisions worth knowing:

- **Depot membership** comes from `user_manages_sectors` (the *Sectors* field on
  the user form), falling back to the employee's current
  `employee_facilities.sectorId`. An in-charge with neither is refused rather
  than shown everything.
- **Scope is on the order's depot, not the sales person's current posting.**
  This is what the client asked for: a depot in-charge sees the sales an
  ex-sales-person made in his depot, and never that person's other-depot sales.
  The filter lives in `SalesPersonWiseSalesService::applyDepotFilter` and
  `PublicFeedPosService::scopedOrders`.

### "Sales person" is a flag, not a heuristic

`employee_facilities.isSalesPerson` now decides the roster. It is editable as a
checkbox on the employee-facility form.

The migration backfills it from the heuristic it replaced (department in
*Sales & Marketing* / *Accounts Department* / *IT Department*, or `sectorId` in
`13, 8, 14, 12`, with status `approved`/`inactive`), so the roster is identical
on deploy day and then becomes the client's to control.

## Endpoints

All under `/api/v1/mobile/sales`, all behind `jwt.verify` plus a permission:

| Route | Permission | Upstream (sales) |
| --- | --- | --- |
| `GET persons` | `salesOrder.read` | `/api/integration/feed-orders/persons` |
| `GET person/{employeeId}/sales` | `salesOrder.read` | `/api/integration/feed-orders/person/{id}/sales` |
| `GET pos/sectors` | `posOrder.read` | `/api/integration/feed-order-sectors` |
| `GET pos/categories` | `posOrder.read` | `/api/integration/feed-order-categories` |
| `GET pos/orders` | `posOrder.read` | `/api/integration/feed-orders/pos` |
| `GET pos/orders/{id}` | `posOrder.read` | `/api/integration/feed-orders/pos/{id}` |

`pos/orders` accepts `sectorName`, `salesPerson`, category filters, dates and
paging. A `sectorName` outside the caller's depots answers 403 rather than
being silently ignored.

Scope travels to the sales app as `sectorCodes[]` (HRM's `sectors.sectorCode`)
**and** `sectorNames[]`. Codes are the documented join key, but the column is
only filled by the sync command and is still null on a database that has never
run it; falling back to names keeps a depot in-charge working instead of showing
him an empty list. See `sales-backend/docs/SECTOR_SYNC_FROM_HRM.md`.

## Deployment

Set on **both** sides, to the same value:

```
SALES_INTEGRATION_TOKEN=<long random string>
```

Then on HRM only:

```
SALES_API_BASE_URL=https://sales.ciphercall.dev   # or http://host.docker.internal:8026 locally
```

Order matters: publish the sales app first (it only adds a guarded route group),
then HRM. An unset token denies every integration request by design, so HRM fails
with a clear 401→502 rather than reading data it should not.

## Tests

- HRM: `php artisan test --filter=MobileSalesProxy` — permission denial, the
  three modes, the empty-depot refusal, and the exact query forwarded upstream.
  Hermetic: it builds only the tables it needs, because the repo's migration
  history cannot build a schema from scratch.
- Sales: `php artisan test --filter='PublicFeedPos|IntegrationFeedPos'` — the
  token guard, the mandatory scope, and that the public routes still answer.

## Related

- `sales-backend/docs/INTEGRATION_POS_API.md` — the sales side contract.
- `sales-backend/docs/PUBLIC_FEED_POS_API.md` — the superseded public
  endpoints, kept for installed builds.
- `frontend/docs/USERS_AND_PERMISSIONS.md` — how to grant the
  permission and assign the role.
- `Attandance_App/docs/POS_PRINTING.md` — the app-side flow.
