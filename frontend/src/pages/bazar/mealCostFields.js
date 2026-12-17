import dayjs from "dayjs";
import { money, numeric, value } from "./bazarFields.js";
export const defaults = () => ({
  month: String(dayjs().month() + 1),
  year: String(dayjs().year()),
});
export const months = Array.from({ length: 12 }, (_, i) => ({
  value: String(i + 1),
  label: dayjs().month(i).format("MMMM"),
}));
export const years = Array.from(
  { length: Math.max(4, dayjs().year() - 2024 + 3) },
  (_, i) => ({ value: String(2024 + i), label: String(2024 + i) })
);
export function period(form) {
  const month = Number(form.month),
    year = Number(form.year);
  return Number.isInteger(month) &&
    month >= 1 &&
    month <= 12 &&
    Number.isInteger(year) &&
    year >= 1900 &&
    year <= 9999
    ? `${year}-${String(month).padStart(2, "0")}`
    : "";
}
export const fields = [
  ["sectorName", "Sector", "18%", false],
  ["bazarCostTotal", "Bazar cost", "8%", true],
  ["avgCost", "Average with cook", "7%", true],
  ["insiderCount", "Employee insider", "5%", false],
  ["outsiderCount", "Employee outsider", "5%", false],
  ["employeeMealCount", "Employee meals", "6%", false],
  ["cookCount", "Cook meals", "5%", false],
  ["totalEMPMealCost", "Employee meal cost", "8%", true],
  ["guestCount", "Guest meals", "5%", false],
  ["guestCost", "Guest cost", "8%", true],
  ["othersCount", "Other meals", "5%", false],
  ["othersCost", "Other cost", "8%", true],
  ["netMealCost", "Net meal cost", "12%", true],
];
export const format = (row, key) =>
  key === "sectorName"
    ? value(row[key])
    : row[key] == null || row[key] === ""
      ? "—"
      : money(row[key]);
export const pdfColumns = [
  {
    key: "sectorName",
    label: "Sector",
    width: "17%",
    lines: (row) => [format(row, "sectorName")],
  },
  {
    key: "bazarCostTotal",
    label: "Bazar cost / Average",
    width: "16%",
    lines: (row) => [
      `Bazar cost: ${format(row, "bazarCostTotal")}`,
      `Average with cook: ${format(row, "avgCost")}`,
    ],
  },
  {
    key: "employeeMealCount",
    label: "Employee meals",
    width: "24%",
    lines: (row) => [
      `Meals: ${format(row, "employeeMealCount")} · Cook: ${format(row, "cookCount")}`,
      `Insider: ${format(row, "insiderCount")} · Outsider: ${format(row, "outsiderCount")}`,
      `Cost: ${format(row, "totalEMPMealCost")}`,
    ],
  },
  {
    key: "guestCount",
    label: "Guest / Other",
    width: "23%",
    lines: (row) => [
      `Guest: ${format(row, "guestCount")} · Cost: ${format(row, "guestCost")}`,
      `Other: ${format(row, "othersCount")} · Cost: ${format(row, "othersCost")}`,
    ],
  },
  {
    key: "netMealCost",
    label: "Net meal cost",
    width: "20%",
    lines: (row) => [format(row, "netMealCost")],
  },
].map((column) => ({
  ...column,
  fontSize: 8,
  paddingHorizontal: 3,
  paddingVertical: 4,
}));
export const sum = (rows, key) =>
  rows.reduce((total, row) => total + numeric(row[key]), 0);
