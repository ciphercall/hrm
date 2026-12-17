# Attendance history page

Route `/attendance-history-report`, menu **Machines & Attendance → Attendance history`,
permission `attendance.read`.

One page that answers, for a single employee or a selected group over a date range: what were the
check-ins and check-outs and where were they captured; what manual edits did admins make; what
leaves were recorded; and which days were absent.

Backend: `GET /api/v1/attendance-history-report` in **HRM backend** — see
`backend/docs/ATTENDANCE_HISTORY_REPORT.md` for the full contract. The backend applies the ZKTeco
team-attendance overlay server-to-server before deriving `dayStatus`, absences and summary, so
terminal punches that never mirrored into HRM appear for both single-employee and "All employees"
selections; if the overlay is unavailable the page still loads the HRM-only report.

## Sub-2-minute checkouts are cleared by the report API

The report/API now hides (clears) any checkout whose timestamp is **less than 2 minutes after its
associated check-in** — the classic accidental double punch. That filtering happens on the backend,
before `dailyRows[]`, `dayStatus` and the summary are derived; the page does no filtering of its own
and simply consumes the filtered response:

- a cleared checkout leaves `dailyRows[].outTime` empty (the in-time and its source/device stay),
  so the day reads as a check-in without a checkout instead of a near-zero working span
- `dayStatus`, working minutes and the available summary counters/CSV/print outputs are all
  derived from that filtered data, so the grid, the summary tiles and the exports agree with each
  other (the incomplete-attendance counter lives on the shared summary contract but is surfaced
  on the team-attendance details grid, not on this page)
- the same 2-minute rule applies to the team-attendance details page, which this page shares its
  employee-summary contract with; do not "restore" a filtered checkout in the frontend

## Files

| File | Role |
| --- | --- |
| `src/pages/attendance/AttendanceHistoryReport.jsx` | Page entry: heading, `GlobalFilters`, summary, section tabs |
| `src/pages/attendance/AttendanceHistory/buildHistoryFields.jsx` | Filter field definitions (12 fields; date range is one field with From → To inputs) |
| `src/pages/attendance/hooks/useAttendanceHistoryReport.js` | Draft → applied query → fetch, pagination, CSV |
| `src/pages/attendance/hooks/useAttendanceHistoryOptions.js` | Sector, sector-scoped employees, leave types |
| `src/pages/attendance/attendanceHistoryFields.js` | Defaults, validation, request params, CSV rows |
| `src/pages/attendance/AttendanceHistory/components/` | Summary cards, section tabs, 4 section tables |
| `src/pages/attendance/AttendanceHistory/components/DailyAttendanceTable.jsx` | Check-ins & check-outs day grid (`GlobalTable`, legend in the `bannerCenter` slot) |
| `src/pages/attendance/AttendanceHistory/components/CheckinPrintTable.jsx` | Print-only A4 landscape sheets: per-sheet header + legend, repeating header, `Page X of Y` |
| `src/pages/attendance/AttendanceHistory/checkinPrintSheets.js` | Pure sheet builder: `MAX_DAYS_PER_PAGE = 31`, `rowsPerSheet`, `buildPrintSheets`; tested by `tests/checkinPrintSheets.test.mjs` |
| `src/pages/attendance/css/AttendanceHistory.css` | Page-only layout additions |
| `src/services/AttendanceHistoryService.js` | Axios service (`ServiceBase`) |

## Filters

| Filter | Purpose |
| --- | --- |
| Sector | Narrows the employee list and the query |
| Employees | Searchable **multi-select** — one, several, or all in the sector (max 500) |
| Date range | One field containing cross-linked From → To date inputs; capped at 400 days |
| Data sections | Show/hide check-ins, manual edits, leaves, absences — its own full-width row below all other inputs, checkboxes in a single horizontal line |
| Punch source | biometric / manual / self / api / transfer |
| Manual edit kind + status | request-based vs direct manual, and the request status |
| Leave type + status | |
| Absence detail | `Absent + no-record days` or `Recorded absences only` |
| Office start, tolerance | Drives dynamic late minutes |

## Sections

- **Check-ins & check-outs** — a compact sector-summary-style day grid
  (`AttendanceHistory/components/DailyAttendanceTable.jsx`): the filter bar uses a compact
  4-column layout with a single **Date range** field (From → To). The narrow sticky employee
  column shows name, emp-id, and two pill rows computed from `dailyRows[].dayStatus` — row 1
  `P/A/L/H`, row 2 late days plus total working time. Each day column is top-left aligned and
  shows the letter chip, late clock badge, colored IN/OUT arrow icons with times (instead of
  In/Out text), device icon, GPS pin only when a location was captured, and the day's working
  hours as a pill. The IN time is green before office start, neutral through
  office start + tolerance, and red after that deadline (`meta.officeStart` /
  `meta.toleranceMinutes`). A punch from a device registered to another sector
  (`in/outDeviceMatch === "other"`) pulses orange in both day cells and the legend; the pin
  opens the existing `PunchLocationMap` hover popup. The legend (`CheckinLegend.jsx`) fills the
  table banner's `bannerCenter` slot next to the record count, on bounded grid tracks so a wide
  legend can never starve the neighbouring column; the grid passes `hideBannerHeading` so the
  banner's title/description block is not rendered at all (flexible legend column, auto count);
  the filter bar's controls are 26px on this page (page-scoped overrides). Print button (gated by
  `permissions.attendance.print`) prints A4-landscape sheets of at most 31 day columns via
  `usePrintView` + `CheckinPrintTable.jsx`, paginated by the pure `checkinPrintSheets.js`
  (`MAX_DAYS_PER_PAGE = 31`, `rowsPerSheet`: 30/22/16/12 rows for ≤7 / ≤14 / ≤21 / more days) —
  31 days fit 12 employees per sheet, so 60 employees is 5 sheets. Each sheet carries its own
  header (title + date range + scope label, `Page X of Y`) and a legend bar, a repeating table
  header, a teal table header, Friday/Saturday weekend tint, zebra rows, status badge pills,
  a late superscript star and a compact working-hours pill; print still mirrors the arrow icons,
  renders the device/GPS glyphs on a compact glyph row beneath the two punch lines (in side, then
  out side) so 31 day columns never overlap, omits uncaptured-location pins, keeps the IN-time
  colours, and retains every field, icon and the dashed other-sector outline. The context label is scope-only (the selected sector, else
  "All sectors") so the sheet header's title and range are never duplicated. The shared
  letterhead and signature footer come from `usePrintView`. There is deliberately no orientation
  choice. The six summary tiles above the grid are colour-keyed per metric
(employees teal, present green, absent rose, leave amber, late orange, manual edits violet) with
per-mode strong values/icons, and the Employees multi-select's portal menu (rendered on `<body>`
via `menuPortalTarget`, outside the workspace scope) is themed explicitly for both modes in
`AttendanceHistory.css` — menu, options, focused/selected states, no-options/loading messages,
and multi-value chips — so it can never fall back to a light surface in dark mode. Page surfaces
(section tabs, hint, empty/expanded text, error banner) likewise use explicit per-mode values:
the `--surface`/`--muted` tokens referenced elsewhere in this file are defined nowhere in `src`,
so every `var(--surface, #ffffff)` fallback historically rendered white in dark mode — do not
reintroduce them here.
- **Manual edits** — request-based edits with their supervisor/HR approver trail, and direct manual
  daily entries. This trail is **derived**, not a value-level audit (no old/new log exists).
- **Leaves** — type, span, days inside the range, status, reason, who applied.
- **Absences** — explicitly recorded absent days and, when enabled, in-range days with no punch, no
  leave and no holiday.

## Reused components (do not rebuild)

`GlobalFilters`, `GlobalTable` (including its optional `bannerCenter` slot — the check-ins
legend is its only consumer — and its opt-in `hideBannerHeading` prop: this grid passes it so the
banner's left title/description block is suppressed and the banner gets the `no-banner-heading`
class; the legend and the record count pill still render, and the `title` prop
("Check-ins, check-outs & locations") is kept only as the table's accessible `aria-label`),
`ExportCSV`, `PunchMeta` / `PunchSourceChips`
(`src/pages/attendance/PunchDetails.jsx`), `PunchLocationMap`, `usePrintView`
(shared letterhead/signatures), and the shared
`circular-page-heading` / `employee-workspace` CSS vocabulary. The `P/A/L/H` day marks are
shared with sector-att-summary via `css/AttendanceMarks.css` (imported by both pages); the
check-ins grid's density overrides are page-scoped under `.checkin-grid` so that page is
unchanged. Page-specific colours are defined for both light and dark surfaces in
`AttendanceHistory.css` (`.dark .checkin-grid …`): punch text, IN/OUT icons, device/pin icons,
IN-time early/late states, other-sector pulse, employee meta, and all pills use mode-safe
values rather than light-mode hexes.

## CSS/build note

`src/pages/attendance/css/AttendanceHistory.css` is imported from the page entry and ships as its
own chunk, so the shared SCSS pipeline is unaffected.

### Nested controls inside a `GlobalFilters` cell

`GlobalFilters.css` styles cells with **element-only** selectors — `.global-filters-control input`
applies `width:100%; height:40px; padding; border; border-radius` to *every* input, and
`.global-filters-field label` applies `display:block; margin-bottom:6px; font-size:12px;
font-weight:600` to *every* label. Any richer control rendered through `field.render()` (like the
"Data sections" checkbox group) inherits both, so a checkbox becomes a 60px square and the labels
break out of their rows.

Scope the page's rules one level deeper (`.attendance-history-section-picker .attendance-history-check …`)
so they win on specificity, and reset explicitly what the shared rule injects — `appearance`, `width`,
`height`, `min-width`, `padding`, `margin`. Do not "fix" this by loosening `GlobalFilters.css`: other
pages depend on those exact values.
