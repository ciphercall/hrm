import dayjs from "dayjs";
import { sectorCodeText, sectorLabelOf } from "../../utils/sectorDisplay.js";
export const value = (input) =>
  input == null || input === "" ? "—" : String(input);
export const numeric = (input) =>
  Number.isFinite(Number(input)) ? Number(input) : 0;
export const round = (input) =>
  Math.round((input + Number.EPSILON) * 100) / 100;
export const money = (input) =>
  numeric(input).toLocaleString("en-US", { maximumFractionDigits: 2 });
export const dateLabel = (input) =>
  input && dayjs(input).isValid()
    ? dayjs(input).format("DD MMM YYYY · ddd")
    : "—";
export const sectorName = (row) => sectorLabelOf(row);
export const person = (input) =>
  typeof input === "object"
    ? input?.name || input?.fullName || "—"
    : value(input);
export const statuses = ["Approved", "Declined", "Pending"].map((label) => ({
  label,
  value: label.toLowerCase(),
}));
export const units = [
  "Piece",
  "Kg",
  "Gram",
  "Liter",
  "Meter",
  "Bag",
  "Inch",
  "Hali",
  "Dozen",
].map((label) => ({ label, value: label }));
export const defaults = () => ({
  bId: "",
  sectorId: "",
  totalAmount: "",
  status: "",
  startDate: "",
  endDate: dayjs().format("YYYY-MM-DD"),
});
export const empty = () => ({
  sectorId: "",
  bDate: dayjs().format("YYYY-MM-DD"),
  discount: 0,
  othersAmount: 0,
  note: "",
  status: "pending",
});
export const blankItem = () => ({
  itemId: "",
  bQty: "",
  unit: "",
  unitPrice: "",
  note: "",
});
export const lineTotal = (row) =>
  round(numeric(row.bQty) * numeric(row.unitPrice));
export const subtotal = (rows) =>
  round(rows.reduce((sum, row) => sum + lineTotal(row), 0));
export const total = (form, rows) =>
  round(subtotal(rows) + numeric(form.othersAmount) - numeric(form.discount));
export const filledItems = (rows) =>
  rows.filter((row) =>
    ["itemId", "bQty", "unit", "unitPrice", "note"].some(
      (key) => row[key] !== "" && row[key] != null
    )
  );
export function validate(form, rows) {
  if (!form.sectorId || !form.bDate || !dayjs(form.bDate).isValid())
    return "Choose a sector and a valid bazar date.";
  const items = filledItems(rows);
  if (!items.length) return "Add at least one bazar item.";
  for (const row of items) {
    if (
      !row.itemId ||
      !row.unit ||
      row.bQty === "" ||
      !Number.isFinite(Number(row.bQty)) ||
      Number(row.bQty) <= 0 ||
      row.unitPrice === "" ||
      !Number.isFinite(Number(row.unitPrice)) ||
      Number(row.unitPrice) < 0
    )
      return "Each item needs an item, unit, positive quantity and a valid non-negative unit price.";
  }
  if (
    ["discount", "othersAmount"].some(
      (key) =>
        form[key] === "" ||
        !Number.isFinite(Number(form[key])) ||
        Number(form[key]) < 0
    )
  )
    return "Discount and other amount must be valid non-negative numbers.";
  if (total(form, items) < 0)
    return "Discount cannot exceed the subtotal plus other amount.";
  return "";
}
export function payload(form, rows, edit = false) {
  const items = filledItems(rows).map(({ _key, ...row }) => ({
    ...row,
    note: row.note || "",
  }));
  return {
    sectorId: form.sectorId,
    bDate: form.bDate,
    totalAmount: total(form, items),
    othersAmount: form.othersAmount,
    discount: form.discount,
    note: form.note,
    bazarDetails: items,
    ...(edit ? { status: form.status, _method: "PUT" } : {}),
  };
}
export function normalizeReport(body, page = 1, limit = 50) {
  const data = Array.isArray(body?.data) ? body.data : [];
  const meta = body?.meta || {};
  const valid = (input) =>
    Number.isSafeInteger(Number(input)) && Number(input) >= 0;
  const amount = meta.total ?? body?.totalCount ?? body?.total;
  const per = Number(meta.per_page ?? body?.per_page);
  return {
    data,
    total: Math.max(
      data.length ? (page - 1) * (per > 0 ? per : limit) + data.length : 0,
      valid(amount) ? Number(amount) : data.length
    ),
    perPage: Number.isSafeInteger(per) && per > 0 ? per : limit,
    server: valid(amount),
  };
}
export const detailFields = [
  ["discount", "Discount", (row) => money(row.discount)],
  ["othersAmount", "Other amount", (row) => money(row.othersAmount)],
  [
    "sumTotalAmount",
    "Cumulative amount",
    (row) => (row.sumTotalAmount == null ? "—" : money(row.sumTotalAmount)),
  ],
  ["note", "Note"],
  ["crBy", "Created by", (row) => person(row.crBy)],
  ["appBy", "Approved by", (row) => person(row.appBy)],
].map(([key, label, format]) => ({
  key,
  label,
  value: format || ((row) => value(row[key])),
}));
export const pdfColumns = [
  {
    key: "bazar",
    label: "Bazar / Date",
    width: "13%",
    fontSize: 8,
    paddingHorizontal: 3,
    paddingVertical: 3,
    lines: (row) => [value(row.bId || row.id), dateLabel(row.bDate)],
  },
  {
    key: "sector",
    label: "Sector",
    width: "11%",
    fontSize: 8,
    paddingHorizontal: 3,
    paddingVertical: 3,
    lines: (row) => [sectorName(row), `Sector code: ${sectorCodeText(row)}`],
  },
  {
    key: "total",
    label: "Total amount",
    width: "10%",
    fontSize: 8,
    paddingHorizontal: 3,
    paddingVertical: 3,
    lines: (row) => [money(row.totalAmount)],
  },
  {
    key: "adjustments",
    label: "Adjustments",
    width: "12%",
    fontSize: 8,
    paddingHorizontal: 3,
    paddingVertical: 3,
    lines: (row) => [
      `Discount ${money(row.discount)}`,
      `Other ${money(row.othersAmount)}`,
    ],
  },
  {
    key: "cumulative",
    label: "Cumulative amount",
    width: "11%",
    fontSize: 8,
    paddingHorizontal: 3,
    paddingVertical: 3,
    lines: (row) => [
      row.sumTotalAmount == null ? "—" : money(row.sumTotalAmount),
    ],
  },
  {
    key: "monthlyTotal",
    label: "Monthly approved total",
    width: "13%",
    fontSize: 8,
    paddingHorizontal: 3,
    paddingVertical: 3,
    lines: (row) => [money(row.displayMonthlyApprovedTotal)],
  },
  {
    key: "note",
    label: "Note",
    width: "10%",
    fontSize: 8,
    paddingHorizontal: 3,
    paddingVertical: 3,
    lines: (row) => [value(row.note)],
  },
  {
    key: "status",
    label: "Status / Approval",
    width: "20%",
    fontSize: 8,
    paddingHorizontal: 3,
    paddingVertical: 3,
    lines: (row) => [
      value(row.status),
      `By ${person(row.crBy)}`,
      `Approved by ${person(row.appBy)}`,
    ],
  },
];

export function monthlyApprovedTotal(rows, row) {
  const month = String(row.bDate || "").slice(0, 7),
    sector = String(row.sector?.id ?? row.sectorId ?? "");
  return round(
    rows
      .filter(
        (item) =>
          String(item.status).toLowerCase() === "approved" &&
          String(item.bDate || "").slice(0, 7) === month &&
          String(item.sector?.id ?? item.sectorId ?? "") === sector
      )
      .reduce((sum, item) => sum + numeric(item.totalAmount), 0)
  );
}
