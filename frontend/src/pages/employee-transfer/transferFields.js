import dayjs from "dayjs";
import { sectorCodeOf } from "../../utils/sectorDisplay.js";
export const value = (input) =>
  input == null || input === "" ? "—" : String(input);
/**
 * Sector label with its system code: `Name (code)`.
 * Transfer rows expose the sector either nested (`row.sector`) or flattened
 * (`row.sectorName`), and the code may live on either shape.
 */
export function sectorName(row) {
  if (!row) return "";
  const name = String(row.sector?.name || row.sectorName || "").trim();
  const code = sectorCodeOf(row);
  if (!name) return code === null ? "" : `Sector #${code}`;
  return code === null ? name : `${name} (${code})`;
}
export const employeeName = (row) =>
  row?.employeeName ||
  [row?.employee?.first_name, row?.employee?.last_name]
    .filter(Boolean)
    .join(" ") ||
  "Employee";
export const dateLabel = (input) =>
  input && dayjs(input).isValid() ? dayjs(input).format("DD MMM YYYY") : "—";
export const statusOptions = ["Approved", "Declined", "Pending"].map(
  (label) => ({ label, value: label.toLowerCase() })
);
export function relationName(row, key) {
  // Sector-এ code যোগ করা label সব view-তে একই রাখতে helper-টাই ব্যবহার করে।
  if (key === "sector") return sectorName(row);
  return (
    row?.[`${key}Name`] ||
    row?.[key]?.[
      key === "company" ? "nameEn" : key === "shift" ? "shiftName" : "name"
    ] ||
    (key === "department"
      ? row?.designation?.department?.name
      : key === "company"
        ? row?.employee?.company?.nameEn
        : undefined)
  );
}
export function assignmentFields(row = {}) {
  return Object.fromEntries(
    ["company", "department", "designation", "sector", "shift"].map((key) => [
      `${key}Id`,
      String(
        row[`${key}Id`] ??
          row[key]?.id ??
          (key === "department"
            ? row.designation?.department?.id
            : key === "company"
              ? row.employee?.company?.id
              : undefined) ??
          ""
      ),
    ])
  );
}
export function transferPayload(form, edit = false) {
  const payload = new FormData();
  Object.entries(form).forEach(([key, input]) =>
    payload.append(key, input ?? "")
  );
  if (edit) payload.append("_method", "PATCH");
  return payload;
}
export const detailFields = [];
export const pdfColumns = [
  {
    key: "employee",
    label: "Employee",
    width: "16%",
    lines: (row) => [
      employeeName(row),
      `Transfer #${row.id}`,
      value(row.employee?.emp_id),
    ],
  },
  {
    key: "company",
    label: "Company",
    width: "14%",
    lines: (row) => [value(relationName(row, "company"))],
  },
  {
    key: "team",
    label: "Team & Role",
    width: "11%",
    lines: (row) => [
      value(relationName(row, "designation")),
      value(relationName(row, "department")),
    ],
  },
  {
    key: "location",
    label: "Destination",
    width: "11%",
    lines: (row) => [value(relationName(row, "sector"))],
  },
  {
    key: "shift",
    label: "Shift",
    width: "10%",
    lines: (row) => [value(relationName(row, "shift"))],
  },
  {
    key: "schedule",
    label: "Transfer date",
    width: "9%",
    lines: (row) => [dateLabel(row.transferDate)],
  },
  {
    key: "description",
    label: "Description",
    width: "15%",
    lines: (row) => [value(row.description)],
  },
  {
    key: "status",
    label: "Status / Owner",
    width: "10%",
    status: true,
    lines: (row) => [
      value(row.status),
      `By ${value(row.crBy)}`,
      `Approved by ${value(row.appBy)}`,
    ],
  },
].map((column) => ({
  ...column,
  width: `${(parseFloat(column.width) / 96) * 100}%`,
  fontSize: column.key === "status" ? 8 : 9,
  headerFontSize: 8,
  paddingHorizontal: 4,
  paddingVertical: 4,
}));
