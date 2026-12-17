import { value } from "../../bazar/bazarFields";

// Dynamic question count অনুযায়ী print column width ভাগ করে।
export default function createResultDetailPdfColumns(keys) {
  return keys.map((key) => ({
    key,
    label: key,
    width:
      (keys.includes("Employee")
        ? key === "Employee"
          ? 30
          : 70 / Math.max(keys.length - 1, 1)
        : 100 / Math.max(keys.length, 1)) + "%",
    fontSize: 9,
    paddingHorizontal: 3,
    paddingVertical: 4,
    singleLine: key === "Employee",
    align: key === "Employee" ? "left" : "center",
    lines: (row) => [value(row[key])],
  }));
}
