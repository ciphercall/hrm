import { value, dateLabel } from "../attendance/attendanceFields.js";
export { value, dateLabel };
export const statusOptions = ["approved", "declined", "pending"].map(
  (value) => ({ value, label: value[0].toUpperCase() + value.slice(1) })
);
export const employeeName = (row) =>
  [row.employee?.first_name, row.employee?.last_name]
    .filter(Boolean)
    .join(" ") ||
  row.employee?.name ||
  "Employee";
export const incrementName = (row) => row.incTitle || `Increment #${row.id}`;
export const money = (input) =>
  input == null || input === ""
    ? "—"
    : Number.isFinite(Number(input))
      ? Number(input).toLocaleString("en-US", { maximumFractionDigits: 2 })
      : String(input);
export const newSalary = (form) =>
  Math.round(
    ((Number(form.currSalary) || 0) + (Number(form.incAmount) || 0)) * 100
  ) / 100;
export const empty = () => ({
  employeeId: "",
  currDeg: "",
  newDeg: "",
  companyId: "",
  sectorId: "",
  incTitle: "",
  incDate: "",
  incNote: "",
  currSalary: "",
  serviceBill: "",
  jDate: "",
  incAmount: "",
  totalSalary: "",
  crBy: "",
  appBy: "",
  status: "",
});
export function fromIncrement(row) {
  return {
    ...empty(),
    ...Object.fromEntries(
      Object.keys(empty()).map((key) => [key, row[key] ?? ""])
    ),
    employeeId: String(row.employee?.id ?? row.employeeId ?? ""),
    newDeg: String(row.designation?.id ?? row.newDeg ?? ""),
    companyId: String(row.company?.id ?? row.companyId ?? ""),
    sectorId: String(row.sector?.id ?? row.sectorId ?? ""),
    incDate: String(row.incDate || "").slice(0, 10),
    jDate: String(row.jDate || "").slice(0, 10),
  };
}
export function facilityFields(employee) {
  const f = employee.facility;
  if (!f) throw Error("This employee has no facility information.");
  return {
    currDeg: [f.designation?.name, f.designation?.department?.name]
      .filter(Boolean)
      .join(" · "),
    newDeg: String(f.designation?.id ?? ""),
    companyId: String(f.company?.id ?? ""),
    sectorId: String(f.sector?.id ?? ""),
    currSalary: f.sGross ?? "",
    serviceBill: f.serviceBill ?? "",
    jDate: String(f.jDate || "").slice(0, 10),
  };
}
export function incrementPayload(form, edit = false) {
  const payload = new FormData();
  for (const key of Object.keys(empty())) payload.append(key, form[key] ?? "");
  if (edit) payload.append("_method", "PATCH");
  return payload;
}
export const filterDefaults = () => ({
  employee: "",
  sector: "",
  status: "",
  start: "",
  end: "",
});
export const detailFields = [
  { key: "title", label: "Increment title", value: incrementName },
  {
    key: "currentDesignation",
    label: "Current designation",
    value: (row) => value(row.currDeg),
  },
  {
    key: "designation",
    label: "New designation",
    value: (row) => value(row.designation?.name),
  },
  {
    key: "serviceBill",
    label: "Service amount",
    value: (row) => money(row.serviceBill),
  },
  {
    key: "joining",
    label: "Joining date",
    value: (row) => dateLabel(row.jDate),
  },
];
