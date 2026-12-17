import dayjs from "dayjs";
export const defaults = () => ({
  sectorId: "",
  durationType: "months",
  durationValue: "1",
  referenceDate: dayjs().format("YYYY-MM-DD"),
  bonusName: "",
  bonusCategory: "",
  bonusType: "flat",
  salaryType: "basic_salary",
  bonusAmount: "",
});
export const types = [
  { value: "flat", label: "Flat" },
  { value: "percentage", label: "Percentage" },
];
export const categories = ["Eid Ul Fitar", "Eid Ul Adha", "yearly"].map(
  (value) => ({ value, label: value === "yearly" ? "Yearly" : value })
);
export const durations = ["days", "months", "years"].map((value) => ({
  value,
  label: value[0].toUpperCase() + value.slice(1),
}));
export const salaries = [
  { value: "gross_salary", label: "Gross salary" },
  { value: "basic_salary", label: "Basic salary" },
];
export const money = (value) =>
  value === null || value === undefined || value === ""
    ? "—"
    : Number.isFinite(Number(value))
      ? Number(value).toLocaleString("en-US", { maximumFractionDigits: 2 })
      : "—";
export const dateLabel = (value) =>
  value && dayjs(value).isValid() ? dayjs(value).format("DD MMM YYYY") : "—";
export function validateScope(form) {
  return !form.sectorId ||
    !durations.some((option) => option.value === form.durationType) ||
    !Number.isInteger(Number(form.durationValue)) ||
    Number(form.durationValue) < 1 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(form.referenceDate) ||
    !dayjs(form.referenceDate).isValid()
    ? "Choose a sector, valid duration and reference date."
    : "";
}
export function validateBonus(form) {
  return !form.bonusName.trim() ||
    !categories.some((option) => option.value === form.bonusCategory) ||
    !types.some((option) => option.value === form.bonusType) ||
    String(form.bonusAmount).trim() === "" ||
    !Number.isFinite(Number(form.bonusAmount)) ||
    Number(form.bonusAmount) < 0 ||
    (form.bonusType === "percentage" &&
      !salaries.some((option) => option.value === form.salaryType))
    ? "Enter a bonus name, category and valid amount or percentage."
    : "";
}
export function calculate(rows, form) {
  if (validateBonus(form)) throw Error(validateBonus(form));
  return rows.map((row) => {
    const base = form.salaryType === "gross_salary" ? row.sGross : row.basics;
    if (
      form.bonusType === "percentage" &&
      (base == null ||
        base === "" ||
        !Number.isFinite(Number(base)) ||
        Number(base) < 0)
    )
      throw Error(
        `Salary is unavailable for ${row.employeeName || row.employeeId}.`
      );
    return {
      ...row,
      calculatedBonus:
        Math.round(
          (form.bonusType === "flat"
            ? Number(form.bonusAmount)
            : (Number(base) * Number(form.bonusAmount)) / 100) * 100
        ) / 100,
    };
  });
}
export const total = (rows) =>
  rows.reduce((sum, row) => sum + (Number(row.calculatedBonus) || 0), 0);
export function bonusPayload(form, rows) {
  const error = validateScope(form) || validateBonus(form);
  if (error) throw Error(error);
  if (!rows.length) throw Error("Load employees before applying bonus.");
  if (
    rows.some(
      (row) =>
        row.employeeId == null ||
        String(row.calculatedBonus ?? "").trim() === "" ||
        !Number.isFinite(Number(row.calculatedBonus)) ||
        Number(row.calculatedBonus) < 0
    )
  )
    throw Error("Each employee must have a valid non-negative bonus amount.");
  return {
    sectorId: Number(form.sectorId),
    bonusType: form.bonusType,
    amount: Number(form.bonusAmount),
    bonusName: form.bonusName.trim(),
    bonusCategory: form.bonusCategory,
    bonusDate: form.referenceDate,
    employeeData: rows.map((row) => ({
      employeeId: row.employeeId,
      sGross: row.sGross,
      basics: row.basics,
      calculatedBonus: Number(row.calculatedBonus),
    })),
  };
}
export const pdfColumns = [
  {
    key: "employee",
    label: "Employee",
    width: "34%",
    lines: (row) => [row.employeeName || "Employee", String(row.employeeId)],
  },
  {
    key: "joined",
    label: "Joined",
    width: "18%",
    lines: (row) => [dateLabel(row.fDate)],
  },
  {
    key: "gross",
    label: "Gross salary",
    width: "16%",
    lines: (row) => [money(row.sGross)],
  },
  {
    key: "basic",
    label: "Basic salary",
    width: "16%",
    lines: (row) => [money(row.basics)],
  },
  {
    key: "bonus",
    label: "Bonus amount",
    width: "16%",
    lines: (row) => [money(row.calculatedBonus)],
  },
];
