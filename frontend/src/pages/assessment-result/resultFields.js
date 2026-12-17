import dayjs from "dayjs";
import { sectorLabelOf } from "../../utils/sectorDisplay.js";
import { value, dateLabel, person } from "../bazar/bazarFields.js";
export const defaults = () => ({
  sectorId: "",
  departmentId: "",
  assessmentId: "",
  status: "",
  startDate: "",
  endDate: dayjs().format("YYYY-MM-DD"),
});
export const assessmentName = (row) =>
  row.assesment?.name || row.assessment?.name || "—";
export const pdfColumns = [
  {
    key: "id",
    label: "ID",
    width: "8%",
    lines: (r) => [value(r.id)],
  },
  {
    key: "date",
    label: "Date",
    width: "12%",
    lines: (r) => [dateLabel(r.date)],
  },
  {
    key: "scope",
    label: "Sector / Department",
    width: "23%",
    lines: (r) => [sectorLabelOf(r.sector), value(r.department?.name)],
  },
  {
    key: "assessment",
    label: "Assessment",
    width: "23%",
    lines: (r) => [assessmentName(r), value(r.weeklyOrMonthly)],
  },
  {
    key: "assessor",
    label: "Assessed by",
    width: "18%",
    lines: (r) => [person(r.assesedBy)],
  },
  {
    key: "status",
    label: "Status",
    width: "16%",
    lines: (r) => [value(r.status)],
  },
];
// API-র JSON string বা array থেকে valid employee mark row নিরাপদে বের করে।
export function parseDetails(input) {
  try {
    const rows = typeof input === "string" ? JSON.parse(input) : input;
    return Array.isArray(rows)
      ? rows.filter((r) => r && typeof r === "object" && !Array.isArray(r))
      : [];
  } catch {
    return [];
  }
}
// Employee id বাদ দিয়ে সব mark row-তে থাকা unique table columns তৈরি করে।
export function detailKeys(rows) {
  return [...new Set(rows.flatMap(Object.keys))].filter(
    (k) => k !== "employeeId"
  );
}

// Audience label থেকে employee type এবং প্রশ্ন API-র filter keys নির্ধারণ করে।
export function questionConfig(audience) {
  const name = String(audience || "")
    .trim()
    .toLowerCase();
  const performance = name.startsWith("performance "),
    role = name.replace("performance ", "");
  if (!["officer", "worker", "supervisor"].includes(role)) return null;
  return {
    employeeType: role === "officer" ? "officer" : "worker",
    questionType: performance ? "For Performance Question" : "For KPI Question",
    questionFor:
      (performance ? "performanceFor" : "for") +
      role[0].toUpperCase() +
      role.slice(1),
  };
}
// একটি question mark বদলে row total নতুন করে গণনা করে।
export function updateMark(row, key, input) {
  const next = { ...row, [key]: input };
  next.Total = Object.keys(next)
    .filter((k) => /^Q\d+$/.test(k))
    .reduce((sum, k) => sum + (Number(next[k]) || 0), 0);
  return next;
}
// প্রতিটি question mark সংখ্যাগত এবং allowed range-এ আছে কি না যাচাই করে।
export function validateMarks(rows, max) {
  if (!rows.length) return "No employees are available for this assessment.";
  if (!Number.isFinite(max) || max < 0)
    return "Unable to determine the allowed marks.";
  for (const row of rows)
    for (const key of Object.keys(row).filter((k) => /^Q\d+$/.test(k))) {
      const n = Number(row[key]);
      if (
        row[key] === "" ||
        row[key] == null ||
        !Number.isFinite(n) ||
        n < 0 ||
        n > max
      )
        return `Enter marks from 0 to ${max} for every question.`;
    }
  return "";
}
// Create/update API-র জন্য metadata ও normalized marks FormData-তে সাজায়।
export function resultPayload(form, rows, edit = false) {
  const data = new FormData();
  for (const key of ["date", "assessmentId", "sectorId", "departmentId"])
    data.append(key, form[key]);
  if (edit) data.append("_method", "PATCH");
  else data.append("weeklyOrMonthly", form.weeklyOrMonthly);
  data.append(
    "details",
    JSON.stringify(
      rows.map((r) => {
        const next = { ...r };
        for (const k of Object.keys(next).filter((k) => /^Q\d+$/.test(k)))
          next[k] = Number(next[k]);
        return updateMark(next, "Total", next.Total);
      })
    )
  );
  return data;
}
