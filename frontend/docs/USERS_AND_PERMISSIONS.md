# Users, roles & permissions

How the HRM admin console grants access, and the one case where a permission is
only half of the story: the sales/POS parts of the attendance mobile app.

## Where things live

| Concept | UI | Backend |
| --- | --- | --- |
| Users (app logins) | `/create-user`, `/update-user/:id` | `users`, `user_has_roles`, `user_manages_sectors` |
| Roles | `/create-role`, `/update-role/:id` | `roles.roleName` + `role_has_permissions` |
| Permission names | `/permissions` | `permissions.name` |
| Employee org placement | `/create-employee-facility` | `employee_facilities` |

There is no `permission:` middleware in the HRM API generally; controllers
enforce permissions inline. The mobile sales proxy is the exception and uses one
(`EnsurePermission`), because six routes share the same rule.

## Granting the mobile sales/POS screens

Three permissions, seeded by migration:

| Permission | Shows |
| --- | --- |
| `salesOrder.read` | Sales report and the sales-person picker |
| `salesOrder.create` | Post booking |
| `posOrder.read` | POS orders, POS invoice, POS challan, receipt printing |

To give someone access:

1. **Role.** Either attach the permissions to an existing role, or use the
   seeded `Depot In-Charge` role (it already carries `salesOrder.read` and
   `posOrder.read`).
2. **Assign the role** on the user form (*Access & permissions → Roles*).
3. **Give them a scope.** A permission without a scope shows nothing:
   - *sales person* — tick **Sales person** on the employee's **facility**
     record (Employee Facility → Employee & assignment). This is the flag the
     roster and the app's "own sales" scope both use.
   - *depot in-charge* — keep the **Sales person** tick off, assign the
     `Depot In-Charge` role, and select the depot(s) in
     *Organization access → Sectors* on the same user form.

An admin/super-admin bypasses both.

## Why the depot is a *scope*, not a permission

A permission answers "may this user open the screen". It cannot answer "which
rows". The `Depot In-Charge` role name is only a marker —
`MobileSalesScopeService` reads it to decide that the user's data is
depot-wide — and the depot list is the ordinary *Sectors* multi-select, already
present on the user form.

That means: changing someone's depot is a data change, not a role change, and
removing the role immediately reverts them to a plain user with no sales view.

## The ex-sales-person rule

A depot in-charge sees every sale whose **order depot** is his, including sales
made by people who have since transferred elsewhere. He never sees those
people's other-depot sales. This is enforced in the sales application
(`applyDepotFilter`), not in this console, so it holds even if the app is
modified.

For the same reason, the sales-person picker is built from the orders, not from
each person's current facility: someone who left the depot still appears while
his sales remain.

## Removing access

1. Untick **Sales person** (or remove the `Depot In-Charge` role) — the data
   scope disappears immediately.
2. Remove the permission from the role if nobody else should have it either.

The app hides the Sales info tile as soon as `get-my-info` reports no permission
or no scope. The server refuses every sales route regardless, so a phone that has
not refreshed still cannot read data.

## Related

- `backend/docs/MOBILE_SALES_POS_PROXY.md` — the full backend contract.
- `Attandance_App/docs/PERMISSION_ACCESS_CONTROL.md` — the app-side gating.
