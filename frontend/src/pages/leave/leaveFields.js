import dayjs from "dayjs";

/** Displays an em dash for empty API values. */
export const value = (input) =>
  input === null || input === undefined || input === "" ? "—" : String(input);

/** Resolves an employee name from the leave API's employee fields. */
export const employeeName = (row) =>
  [row.employee?.first_name, row.employee?.last_name]
    .filter(Boolean)
    .join(" ") ||
  row.employee?.employeeName ||
  "Employee";

/** Formats valid dates consistently in leave tables, forms, and reports. */
export const dateLabel = (input) =>
  input && dayjs(input).isValid() ? dayjs(input).format("DD MMM YYYY") : "—";

/** Counts leave days inclusively and returns zero for invalid or missing ranges. */
export const duration = (row) =>
  row.startDate &&
  row.endDate &&
  dayjs(row.startDate).isValid() &&
  dayjs(row.endDate).isValid()
    ? Math.max(
        0,
        dayjs(row.endDate)
          .startOf("day")
          .diff(dayjs(row.startDate).startOf("day"), "day") + 1
      )
    : 0;

export const statusOptions = ["approved", "declined", "pending"].map(
  (status) => ({
    value: status,
    label: status[0].toUpperCase() + status.slice(1),
  })
);

/** Returns initial form values for a new leave request. */
export const empty = () => ({
  employeeId: "",
  leaveTypeId: "",
  startDate: "",
  endDate: "",
  reason: "",
  note: "",
  crBy: "",
  appBy: "",
  status: "",
  override: false,
  document: null,
});

/** Converts a saved leave record into editable strings and date input values. */
export function fromLeave(row) {
  return {
    ...empty(),
    ...Object.fromEntries(
      ["reason", "note", "crBy", "appBy", "status"].map((key) => [
        key,
        row[key] ?? "",
      ])
    ),
    employeeId: String(row.employee?.id ?? row.employeeId ?? ""),
    leaveTypeId: String(row.leaveType?.id ?? row.leaveTypeId ?? ""),
    startDate: String(row.startDate || "").slice(0, 10),
    endDate: String(row.endDate || "").slice(0, 10),
  };
}

/** Creates the multipart request and includes override only for new requests. */
export function leavePayload(form, edit = false) {
  const payload = new FormData();
  const fields = [
    "employeeId",
    "leaveTypeId",
    "startDate",
    "endDate",
    "reason",
    "note",
    "crBy",
    "appBy",
    "status",
  ];

  for (const key of fields) payload.append(key, form[key] ?? "");
  if (form.document) payload.append("document", form.document);
  if (edit) payload.append("_method", "PATCH");
  else payload.append("override", form.override ? "1" : "0");
  return payload;
}

/** Totals approved leave days by calendar year, clipping the current year to today. */
export function yearlyDays(rows, today = dayjs()) {
  const counts = {};

  for (const row of rows) {
    if (String(row.status).toLowerCase() !== "approved" || !duration(row))
      continue;

    const start = dayjs(row.startDate).startOf("day");
    const end = dayjs(row.endDate).startOf("day");
    for (let year = start.year(); year <= end.year(); year++) {
      let first = dayjs(`${year}-01-01`);
      let last = dayjs(`${year}-12-31`);
      if (start.isAfter(first)) first = start;
      if (end.isBefore(last)) last = end;
      if (year === today.year() && today.startOf("day").isBefore(last))
        last = today.startOf("day");

      if (!last.isBefore(first)) {
        counts[year] = (counts[year] || 0) + last.diff(first, "day") + 1;
      }
    }
  }
  return counts;
}

/** Allows only absolute web URLs and same-origin paths for document links. */
export const documentUrl = (row) =>
  /^(https?:\/\/|\/(?!\/))/.test(row.document || "") ? row.document : null;

/** Defines the column order and line formatting for the leave PDF report. */
export const pdfColumns = [
  {
    key: "employee",
    label: "Employee",
    width: "17%",
    lines: (row) => [employeeName(row), value(row.employee?.emp_id)],
  },
  {
    key: "type",
    label: "Leave type",
    width: "11%",
    lines: (row) => [value(row.leaveType?.lName)],
  },
  {
    key: "dates",
    label: "Schedule",
    width: "19%",
    lines: (row) => [
      `${dateLabel(row.startDate)} – ${dateLabel(row.endDate)}`,
      `${duration(row)} days`,
    ],
  },
  {
    key: "reason",
    label: "Reason",
    width: "13%",
    lines: (row) => [value(row.reason)],
  },
  {
    key: "note",
    label: "Note",
    width: "13%",
    lines: (row) => [value(row.note)],
  },
  {
    key: "approval",
    label: "Approval details",
    width: "21%",
    lines: (row) => [
      `Created: ${value(row.crBy)}`,
      `Approved: ${value(row.appBy)}`,
    ],
  },
  {
    key: "status",
    label: "Status",
    width: "6%",
    lines: (row) => [value(row.status)],
  },
].map((column) => ({
  ...column,
  fontSize: 10,
  headerFontSize: 10,
  paddingHorizontal: 4,
  paddingVertical: 4,
}));
