import dayjs from "dayjs";
import {
  sectorCodeOf,
  sectorLabelOf,
  sectorNamesWithCodes,
} from "../../utils/sectorDisplay.js";

export const text = (value) =>
  value == null || value === "" ? "—" : String(value);
export const dateLabel = (value) =>
  value && dayjs(value).isValid() ? dayjs(value).format("DD MMM YYYY") : "—";
// Worker directory-এর filter form শুরু/clear করার values ফেরত দেয়।
export const defaults = () => ({
  name: "",
  mobile: "",
  conWorkerId: "",
  sectorId: "",
  workerType: "",
  status: "",
  startDate: "",
  endDate: "",
});
export const number = (value) =>
  Number.isFinite(Number(value)) ? Number(value) : 0;
export const money = (value) =>
  number(value).toLocaleString("en-US", { maximumFractionDigits: 2 });
export const workerName = (row) =>
  typeof row.worker === "string"
    ? row.worker
    : row.worker?.name ||
      row.contractualWorker?.name ||
      row.name ||
      `Worker #${row.conWorkerId ?? row.id ?? ""}`;
export const workerPdfColumns = [
  {
    key: "worker",
    label: "Worker",
    width: "14%",
    lines: (row) => [workerName(row), row.conWorkerId || `#${row.id}`],
  },
  {
    key: "contact",
    label: "Contact",
    width: "12%",
    lines: (row) => [row.mobile || "—", row.address || "—"],
  },
  {
    key: "workerType",
    label: "Worker type",
    width: "9%",
    lines: (row) => [row.workerType || "—"],
  },
  {
    key: "payment",
    label: "Payment terms",
    width: "11%",
    lines: (row) => [money(row.paymentAmount), row.paymentCycle || "—"],
  },
  {
    key: "joinDate",
    label: "Joining date",
    width: "8%",
    lines: (row) => [dateLabel(row.joinDate)],
  },
  {
    key: "referBy",
    label: "Referred by",
    width: "8%",
    lines: (row) => [row.referBy || "—"],
  },
  {
    key: "note",
    label: "Note",
    width: "14%",
    lines: (row) => [row.note || "—"],
  },
  {
    key: "audit",
    label: "Created / approved",
    width: "10%",
    lines: (row) => [`Created: ${row.crBy || "—"}`, `Approved: ${row.appBy || "—"}`],
  },
  {
    key: "status",
    label: "Status",
    width: "8%",
    status: true,
    lines: (row) => [row.status || "—"],
  },
].map((column) => ({
  ...column,
  width: `${(parseFloat(column.width) / 94) * 100}%`,
  fontSize: 9,
  headerFontSize: 8,
  paddingHorizontal: 4,
  paddingVertical: 4,
}));
export const workerTypes = [
  "Construction",
  "Plumbing",
  "Cleaning",
  "Woodwork",
  "Maintence",
  "Fertilizer Labour",
  "Painter",
].map((label) => ({ label, value: label.toLowerCase() }));
export const workerStatuses = ["Active", "Inactive", "Declined", "Pending"].map(
  (label) => ({ label, value: label.toLowerCase() })
);
export const approvalStatuses = ["Approved", "Declined", "Pending"].map(
  (label) => ({ label, value: label.toLowerCase() })
);
// Multi-sector rows carry `sectors`; single-sector rows carry `sector`/`sectorName`.
// `row.name` is the worker name, so it must never be treated as a sector name.
export const sectorName = (row) => {
  if (Array.isArray(row?.sectors) && row.sectors.length)
    return sectorNamesWithCodes(row.sectors);
  if (row?.sector || row?.sectorName || row?.sector_name)
    return sectorLabelOf(row);
  const code = sectorCodeOf(row);
  return code === null ? "—" : `Sector #${code}`;
};
export const mealCount = (row) =>
  number(row.breakfast) + number(row.lunch) + number(row.dinner);
export const attendanceOptions = [
  { value: "0.5", label: "Half present" },
  { value: "1.0", label: "Full present" },
  { value: "1.5", label: "One and half present" },
  { value: "2.0", label: "Double present" },
  { value: "absent", label: "Absent" },
];
export function attendanceValue(value) {
  const numeric = Number(String(value).split("_")[0]);
  return [0.5, 1, 1.5, 2].includes(numeric) ? numeric.toFixed(1) : "absent";
}
export function attendancePayload(form, rows, edit = false) {
  return {
    sectorId: form.sectorId,
    totalMeals: 0,
    totalPresent: 0,
    cwDate: form.cwDate,
    paymentStatus: "unpaid",
    status: "pending",
    details: rows.map((row) => ({
      ...row,
      workerType: row.workerType || "",
      workAttendance: edit
        ? attendanceValue(row.workAttendance)
        : attendanceValue(row.workAttendance).substring(0, 3),
    })),
    ...(edit ? { _method: "PATCH" } : {}),
  };
}
export function adjustedPayment(row) {
  return (
    number(row.netPayable) +
    number(row.othersPayable) -
    number(row.othersReceivable)
  );
}
export function paymentRows(rows, type) {
  return rows.filter((row) => row.workerType === type);
}
export function paymentPayload(form, rows, today) {
  return {
    billingDate: today,
    workStartDate: form.dateFrom,
    workEndDate: form.dateTo,
    workerType: form.workerType,
    sectorIds: form.sectorIds,
    contract_payment_details: paymentRows(rows, form.workerType).map(
      ({ _key, ...row }) => ({
        ...row,
        adjustedPayable: adjustedPayment(row),
        meal: null,
        attendance: null,
        workingDays: row.totalPresent,
      })
    ),
  };
}
export function normalizeList(body) {
  const container = body?.data;
  const data = Array.isArray(container)
    ? container
    : Array.isArray(container?.data)
      ? container.data
      : [];
  const meta =
    body?.meta ||
    container?.meta ||
    (!Array.isArray(container) ? container : {}) ||
    {};
  const total = Number(
      meta.total ??
        body?.total ??
        body?.totalCount ??
        container?.total ??
        container?.totalCount
    ),
    limit = Number(
      meta.per_page ??
        meta.perPage ??
        body?.per_page ??
        body?.perPage ??
        container?.per_page ??
        container?.perPage
    );
  return {
    data,
    meta:
      Number.isSafeInteger(total) &&
      total >= 0 &&
      Number.isSafeInteger(limit) &&
      limit > 0
        ? { total, limit }
        : null,
  };
}
export const validRange = (from, to) => !from || !to || from <= to;
