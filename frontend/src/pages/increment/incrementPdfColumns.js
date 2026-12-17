import {
  incrementName,
  employeeName,
  money,
  value,
  dateLabel,
} from "./incrementFields";
import { sectorLabelOf } from "../../utils/sectorDisplay.js";

// Print ও CSV report-এর জন্য increment column layout নির্ধারণ করে।
export const pdfColumns = [
  {
    key: "company",
    label: "Company",
    width: "14%",
    lines: (row) => [value(row.company?.nameEn)],
  },
  {
    key: "employee",
    label: "Employee / Increment",
    width: "18%",
    lines: (row) => [
      employeeName(row),
      value(row.employee?.emp_id),
      incrementName(row),
    ],
  },
  {
    key: "role",
    label: "Sector / Designation",
    width: "16%",
    lines: (row) => [
      sectorLabelOf(row.sector),
      `Current: ${value(row.currDeg)}`,
      `New: ${value(row.designation?.name)}`,
    ],
  },
  {
    key: "salary",
    label: "Salary change",
    width: "17%",
    lines: (row) => [
      `Current ${money(row.currSalary)}`,
      `Increment ${money(row.incAmount)}`,
      `New ${money(row.totalSalary)}`,
    ],
  },
  {
    key: "schedule",
    label: "Schedule",
    width: "10%",
    lines: (row) => [dateLabel(row.incDate), `Joined ${dateLabel(row.jDate)}`],
  },
  {
    key: "handledBy",
    label: "Handled by",
    width: "12%",
    lines: (row) => [
      `Created: ${value(row.crBy)}`,
      `Approved: ${value(row.appBy)}`,
    ],
  },
  {
    key: "note",
    label: "Note",
    width: "8%",
    lines: (row) => [value(row.incNote)],
  },
  {
    key: "status",
    label: "Status",
    width: "5%",
    lines: (row) => [value(row.status)],
  },
].map((column) => ({
  ...column,
  fontSize: 7.5,
  paddingHorizontal: 4,
  paddingVertical: 4,
}));
