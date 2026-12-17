import dayjs from "dayjs";
export const text = (value) =>
  value === null || value === undefined || value === "" ? "—" : String(value);
export const employeeName = (row) =>
  [row.employee?.first_name, row.employee?.last_name]
    .filter(Boolean)
    .join(" ") ||
  row.employee?.employeeName ||
  "Employee";
export const employeeLabel = (row) =>
  `${employeeName(row)} · ${text(row.employee?.emp_id)}`;
export const leaveType = (row) =>
  [row.newLeaveType?.leaveName, row.newLeaveType?.code]
    .filter(Boolean)
    .join(" · ") || "—";
export const dateLabel = (value) =>
  value && dayjs(value).isValid() ? dayjs(value).format("DD MMM YYYY") : "—";
export const defaults = () => ({
  employee: "",
  year: "",
  type: "",
  from: "",
  to: dayjs().format("YYYY-MM-DD"),
});
export function requestParams(filters, page = 1, limit = 50) {
  return {
    employeeId: filters.employee,
    newLeaveYearId: filters.year,
    newLeaveTypeId: filters.type,
    startDate: filters.from,
    endDate: filters.to,
    page,
    limit,
  };
}
export const validate = (filters) =>
  filters.from && filters.to && filters.from > filters.to
    ? "End date must be on or after Start date."
    : "";
export const quantities = ["earned", "used", "adjusted", "balance"];
export const totals = (rows) =>
  Object.fromEntries(
    quantities.map((key) => [
      key,
      rows.reduce((sum, row) => sum + (Number(row[key]) || 0), 0),
    ])
  );
export const detailFields = [
  { key: "id", label: "Stock ID", value: (row) => text(row.id) },
  {
    key: "employeeId",
    label: "Employee ID",
    value: (row) => text(row.employee?.emp_id),
  },
  {
    key: "year",
    label: "Leave year",
    value: (row) => text(row.newLeaveYear?.year),
  },
  { key: "type", label: "Leave type", value: leaveType },
  {
    key: "updated",
    label: "Last updated",
    value: (row) => dateLabel(row.lastUpdated),
  },
  ...quantities.map((key) => ({
    key,
    label: key[0].toUpperCase() + key.slice(1),
    value: (row) => text(row[key]),
  })),
];
export const pdfColumns = [
  {
    key: "employee",
    label: "Employee",
    width: "27%",
    lines: (row) => [
      employeeName(row),
      `ID: ${text(row.employee?.emp_id)}`,
      `Stock #: ${text(row.id)}`,
    ],
  },
  {
    key: "leave",
    label: "Year / Leave type",
    width: "23%",
    lines: (row) => [text(row.newLeaveYear?.year), leaveType(row)],
  },
  {
    key: "updated",
    label: "Last updated",
    width: "14%",
    lines: (row) => [dateLabel(row.lastUpdated)],
  },
  ...quantities.map((key) => ({
    key,
    label: key[0].toUpperCase() + key.slice(1),
    width: "9%",
    lines: (row) => [text(row[key])],
  })),
].map((column) => ({
  ...column,
  fontSize: 9,
  headerFontSize: 8,
  paddingHorizontal: 3,
  paddingVertical: 2,
}));
export const csvRows = (rows) =>
  rows.map((row) => ({
    "Stock ID": row.id,
    Employee: employeeName(row),
    "Employee ID": row.employee?.emp_id,
    "Leave year": row.newLeaveYear?.year,
    "Leave type": leaveType(row),
    "Last updated": row.lastUpdated,
    Earned: row.earned,
    Used: row.used,
    Adjusted: row.adjusted,
    Balance: row.balance,
  }));
export async function loadAllStocks(service, filters, signal) {
  const records = [],
    seen = new Set();
  let page = 1;
  for (;;) {
    const result = await service.getAllPaginated(
      requestParams(filters, page, 200),
      { signal }
    );
    if (signal?.aborted) throw new Error("Request cancelled");
    if (!Array.isArray(result.data)) throw new Error("Invalid stock response");
    let added = 0;
    for (const row of result.data) {
      const key = row.id;
      if (key == null || !seen.has(key)) {
        records.push(row);
        added++;
        if (key != null) seen.add(key);
      }
    }
    const total = Number(result.meta?.total),
      last = Number(result.meta?.last_page);
    if (
      (Number.isFinite(total) && records.length >= total) ||
      (last > 0 && page >= last) ||
      !result.data.length
    )
      return records;
    if (!added)
      throw new Error("Unable to load the next stock page. Please retry.");
    page++;
  }
}

export function paginationNumber(input, fallback, min = 0) {
  if (typeof input !== "number" && typeof input !== "string") return fallback;
  const raw =
    typeof input === "string" ? input.trim().replace(/,/g, "") : input;
  if (raw === "") return fallback;
  const number = Number(raw);
  return Number.isSafeInteger(number) && number >= min ? number : fallback;
}
export function stockPagination(meta = {}, rows = [], page = 1, limit = 50) {
  const currentPage = paginationNumber(meta?.current_page, page, 1);
  const perPage = paginationNumber(meta?.per_page, limit, 1);
  const minimum = rows.length ? (currentPage - 1) * perPage + rows.length : 0;
  return {
    page: currentPage,
    limit: perPage,
    total: Math.max(minimum, paginationNumber(meta?.total, minimum)),
  };
}
