import { period } from "../bazar/mealCostFields.js";
import { sectorCodeOf, sectorLabelOf } from "../../utils/sectorDisplay.js";
export const audiences = [
  "officer",
  "worker",
  "supervisor",
  "performance officer",
  "performance worker",
  "performance supervisor",
].map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }));
export const frequencies = ["Weekly", "Monthly"].map((label) => ({
  label,
  value: label,
}));
export const statuses = ["Pending", "Approved", "Closed", "Declined"].map(
  (label) => ({ label, value: label.toLowerCase() })
);
export const defaults = () => ({
  name: "",
  sectorId: "",
  departmentId: "",
  month: "",
  year: "",
  assessmentFor: "",
  weeklyOrMonthly: "",
  status: "",
  totalMark: "",
});
export const empty = () => ({
  name: "",
  sectorId: "",
  departmentId: "",
  month: "",
  year: "",
  assessmentFor: "",
  weeklyOrMonthly: "",
  totalMark: "",
});
export const departmentName = (r) => r.department?.name || "—";
// Assessment row-এর নিজের `name` ভুল করে sector নাম হয়ে যাওয়া এড়াতে
// sector তথ্য আলাদা করে পাঠিয়ে `Name (code)` লেবেল বানানো হয়।
export const sectorName = (r) =>
  sectorLabelOf({
    sector: r?.sector,
    sectorName: r?.sectorName,
    sectorCode: sectorCodeOf(r),
  });
export function questionFor(value) {
  return (
    {
      officer: "forOfficer",
      worker: "forWorker",
      supervisor: "forSupervisor",
      "performance officer": "performanceForOfficer",
      "performance worker": "performanceForWorker",
      "performance supervisor": "performanceForSupervisor",
    }[value] || ""
  );
}
export function validate(f) {
  if (
    !String(f.name).trim() ||
    !f.sectorId ||
    !f.departmentId ||
    !audiences.some((a) => a.value === f.assessmentFor) ||
    !frequencies.some((a) => a.value === f.weeklyOrMonthly) ||
    !period(f)
  )
    return "Enter a name and choose sector, department, audience, frequency, month and year.";
  if (
    f.totalMark === "" ||
    !Number.isFinite(Number(f.totalMark)) ||
    Number(f.totalMark) < 0
  )
    return "Enter a valid non-negative total mark.";
  return "";
}
export function payload(f, edit = false) {
  const b = new FormData();
  for (const k of [
    "name",
    "sectorId",
    "departmentId",
    "assessmentFor",
    "weeklyOrMonthly",
    "totalMark",
  ])
    b.append(k, f[k] ?? "");
  b.append("month", period(f));
  if (edit) b.append("_method", "PATCH");
  return b;
}
export function queryParams(f) {
  const { year, month, ...rest } = f;
  return { ...rest, month: year && month ? period(f) : "" };
}
export const pdfColumns = [
  {
    key: "name",
    label: "Assessment",
    width: 25,
    lines: (r) => [r.name || "—", `#${r.id}`],
  },
  {
    key: "scope",
    label: "Sector / Department",
    width: 25,
    lines: (r) => [sectorName(r), departmentName(r)],
  },
  {
    key: "period",
    label: "Period",
    width: 15,
    lines: (r) => [r.month || "—", r.weeklyOrMonthly || "—"],
  },
  {
    key: "audience",
    label: "Assessment for",
    width: 15,
    lines: (r) => [r.assessmentFor || "—"],
  },
  {
    key: "marks",
    label: "Marks / Status",
    width: 20,
    lines: (r) => [String(r.totalMark ?? "—"), r.status || "—"],
  },
];
