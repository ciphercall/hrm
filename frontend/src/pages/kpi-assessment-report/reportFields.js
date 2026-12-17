import dayjs from "dayjs";
import { numeric } from "../bazar/bazarFields.js";
export const defaults = () => ({
  sectorId: "",
  departmentId: "",
  assessmentId: "",
  assessmentFor: "",
  weeklyOrMonthly: "",
  status: "",
  month: "",
  serviceBillMinPercentage: 80,
  startDate: dayjs().subtract(1, "year").format("YYYY-MM-DD"),
  endDate: dayjs().format("YYYY-MM-DD"),
});
export function validate(form) {
  if (form.startDate && form.endDate && form.startDate > form.endDate)
    return "From date cannot be after to date.";
  if (
    form.serviceBillMinPercentage !== "" &&
    (!Number.isFinite(Number(form.serviceBillMinPercentage)) ||
      Number(form.serviceBillMinPercentage) < 0 ||
      Number(form.serviceBillMinPercentage) > 100)
  )
    return "Service bill minimum percentage must be between 0 and 100.";
  return "";
}
export function monthlyScores(groups) {
  const map = {};
  for (const group of groups) {
    const month = String(group.date || "").slice(0, 7);
    for (const e of group.employees || []) {
      if (e.employeeId == null) continue;
      const key = month + "-" + e.employeeId;
      const score = map[key] || (map[key] = { obtained: 0, total: 0 });
      score.obtained += numeric(e.obtainedMark);
      score.total += numeric(e.totalMark);
    }
  }
  return map;
}
export function billInfo(group, employee, scores, threshold) {
  const score = scores[
    String(group.date || "").slice(0, 7) + "-" + employee.employeeId
  ] || { obtained: 0, total: 0 };
  const percentage = score.total > 0 ? (score.obtained / score.total) * 100 : 0;
  const eligible = score.total > 0 && percentage >= Number(threshold);
  return {
    percentage,
    eligible,
    payable: eligible ? numeric(employee.serviceBill) : 0,
  };
}
