export const types = ["For KPI Question", "For Performance Question"].map(
  (label) => ({ label, value: label })
);
export const audiences = [
  ["forWorker", "For Worker"],
  ["forOfficer", "For Officer"],
  ["forSupervisor", "For Supervisor"],
  ["performanceForWorker", "Performance Worker"],
  ["performanceForOfficer", "Performance Officer"],
  ["performanceForSupervisor", "Performance Supervisor"],
].map(([value, label]) => ({ value, label }));
export const defaults = () => ({
  department: "",
  question: "",
  kpiOrPerformanceQue: "",
  questionFor: "",
});
export const empty = () => ({
  department: "",
  question: "",
  kpiOrPerformanceQue: "",
  perQueMark: "",
  ...Object.fromEntries(audiences.map((a) => [a.value, false])),
});
export const departmentName = (r) =>
  r.departmentId?.name || r.department?.name || "—";
export const audienceLabels = (r) =>
  audiences
    .filter((a) => Number(r[a.value]) === 1 || r[a.value] === true)
    .map((a) => a.label);
export function changeType(form, value) {
  return {
    ...form,
    kpiOrPerformanceQue: value,
  };
}
export function validate(f) {
  if (
    !String(f.question).trim() ||
    !f.department ||
    !types.some((t) => t.value === f.kpiOrPerformanceQue)
  )
    return "Enter a question and choose a department and question type.";
  if (
    f.perQueMark === "" ||
    !Number.isFinite(Number(f.perQueMark)) ||
    Number(f.perQueMark) < 0
  )
    return "Enter a valid non-negative mark.";
  return "";
}
export function payload(form) {
  const body = new FormData();
  for (const key of [
    "question",
    "department",
    "perQueMark",
    "kpiOrPerformanceQue",
  ])
    body.append(key, form[key] ?? "");
  for (const a of audiences) body.append(a.value, form[a.value] ? 1 : 0);
  return body;
}
export const pdfColumns = [
  { key: "id", label: "ID", width: 6, lines: (r) => [String(r.id)] },
  {
    key: "question",
    label: "Question",
    width: 40,
    lines: (r) => [r.question || "—"],
  },
  {
    key: "department",
    label: "Department",
    width: 18,
    lines: (r) => [departmentName(r)],
  },
  {
    key: "type",
    label: "Type / Marks",
    width: 17,
    lines: (r) => [r.kpiOrPerformanceQue || "—", String(r.perQueMark ?? "—")],
  },
  {
    key: "audience",
    label: "Question for",
    width: 19,
    lines: (r) => (audienceLabels(r).length ? audienceLabels(r) : ["—"]),
  },
];
