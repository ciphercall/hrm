import dayjs from "dayjs";
import {
  numeric,
  value,
  person,
  sectorName,
  dateLabel,
} from "../bazar/bazarFields.js";
export const keys = ["breakfast", "lunch", "dinner"];
export const counts = (rows) =>
  keys.map((key) =>
    (rows || []).reduce((sum, row) => sum + numeric(row[key]), 0)
  );
export const rowTotal = (row) =>
  keys.reduce((sum, key) => sum + numeric(row[key]), 0);
export const empTotal = (row) =>
  numeric(row.bTotal) + numeric(row.lTotal) + numeric(row.dTotal);
export const guestTotal = (row) =>
  numeric(row.guestBTotal) +
  numeric(row.guestLTotal) +
  numeric(row.guestDTotal);
export const total = (row) =>
  empTotal(row) + guestTotal(row) + numeric(row.otherMealsCount);
export const editable = (date, now = dayjs()) =>
  !!date &&
  dayjs(date).isValid() &&
  dayjs(now).isBefore(dayjs(date).endOf("month").add(2, "day"));
export const defaults = () => ({
  mealId: "",
  sectorId: "",
  status: "",
  startDate: "",
  endDate: dayjs().format("YYYY-MM-DD"),
});
export const blankOther = () => ({
  name: "",
  phone: "",
  breakfast: 0,
  lunch: 0,
  dinner: 0,
  note: "",
});
export const cleanRows = (rows) =>
  (rows || []).map(({ _key, ...row }) => ({
    ...row,
    ...Object.fromEntries(keys.map((key) => [key, Number(row[key] || 0)])),
  }));
export const validOther = (rows) =>
  (rows || []).filter(
    (row) =>
      row.name?.trim() ||
      row.phone?.trim() ||
      row.note?.trim() ||
      keys.some(
        (key) =>
          row[key] !== "" &&
          row[key] != null &&
          (Number(row[key]) !== 0 || !Number.isFinite(Number(row[key])))
      )
  );
export function validateRows(groups, requireMeals = true) {
  if (
    groups
      .flat()
      .some((row) =>
        keys.some(
          (key) =>
            row[key] === "" ||
            !Number.isSafeInteger(Number(row[key])) ||
            Number(row[key]) < 0
        )
      )
  )
    return "Meal quantities must be non-negative whole numbers.";
  if (requireMeals && !groups.flat().some((row) => rowTotal(row) > 0))
    return "Enter at least one meal quantity greater than zero.";
  return "";
}
export const detailFields = [
  ["bTotal", "Employee breakfast"],
  ["lTotal", "Employee lunch"],
  ["dTotal", "Employee dinner"],
  ["guestBTotal", "Guest breakfast"],
  ["guestLTotal", "Guest lunch"],
  ["guestDTotal", "Guest dinner"],
  ["otherMealsCount", "Other meals"],
  ["note", "Note"],
  ["crBy", "Created by"],
  ["appBy", "Approved by"],
].map(([key, label]) => ({
  key,
  label,
  value: (row) =>
    ["crBy", "appBy"].includes(key)
      ? person(row[key])
      : key === "note"
        ? value(row[key])
        : String(numeric(row[key])),
}));
const mealPdfColumns = [
  {
    key: "meal",
    label: "Meal / Date",
    width: "11%",
    lines: (r) => [value(r.mealId || r.id), dateLabel(r.mDate)],
  },
  {
    key: "sector",
    label: "Sector",
    width: "10%",
    lines: (r) => [sectorName(r)],
  },
  {
    key: "employeeMeals",
    label: "Employee meals",
    width: "14%",
    lines: (r) => [
      `Breakfast: ${numeric(r.bTotal)}`,
      `Lunch: ${numeric(r.lTotal)}`,
      `Dinner: ${numeric(r.dTotal)}`,
    ],
  },
  {
    key: "guestMeals",
    label: "Guest meals",
    width: "14%",
    lines: (r) => [
      `Breakfast: ${numeric(r.guestBTotal)}`,
      `Lunch: ${numeric(r.guestLTotal)}`,
      `Dinner: ${numeric(r.guestDTotal)}`,
    ],
  },
  {
    key: "otherMeals",
    label: "Other meals",
    width: "8%",
    lines: (r) => [String(numeric(r.otherMealsCount))],
  },
  {
    key: "total",
    label: "Total",
    width: "8%",
    lines: (r) => [String(total(r))],
  },
  {
    key: "note",
    label: "Note",
    width: "12%",
    lines: (r) => [value(r.note)],
  },
  {
    key: "status",
    label: "Status / Approval",
    width: "17%",
    lines: (r) => [
      value(r.status),
      `Created by ${person(r.crBy)}`,
      `Approved by ${person(r.appBy)}`,
    ],
  },
];
export const pdfColumns = mealPdfColumns.map((column) => ({
  ...column,
  fontSize: 8,
  headerFontSize: 8,
  paddingHorizontal: 4,
  paddingVertical: 4,
}));
