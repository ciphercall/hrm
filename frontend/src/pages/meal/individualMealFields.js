import {
  defaults as trackDefaults,
  validate as trackValidate,
} from "./employeeMealTrackFields.js";
export const defaults = () => ({ ...trackDefaults(), sectorId: "" });
export const validate = (form) =>
  !form.sectorId ? "Select a sector." : trackValidate(form);
export const keys = ["breakfast", "lunch", "dinner"];
export const qty = (value) =>
  Number.isFinite(Number(value)) ? Number(value) : 0;
export function normalize(rows) {
  return (Array.isArray(rows) ? rows : []).map((r, i) => ({
    ...r,
    id: `${r.mealId}-${i}`,
    newBreakfast: r.breakfast ?? 0,
    newLunch: r.lunch ?? 0,
    newDinner: r.dinner ?? 0,
  }));
}
export function changes(rows) {
  return rows.filter((r) =>
    keys.some(
      (k) =>
        Number(r[k] ?? 0) !== Number(r["new" + k[0].toUpperCase() + k.slice(1)])
    )
  );
}
export function validateRows(rows) {
  for (const r of rows) {
    if (r.mealId == null)
      return "A meal record is missing its ID. Reload before saving.";
    for (const k of keys) {
      const value = r["new" + k[0].toUpperCase() + k.slice(1)];
      if (
        value === "" ||
        !Number.isSafeInteger(Number(value)) ||
        Number(value) < 0
      )
        return "Enter a non-negative whole number for every meal quantity.";
    }
  }
  return "";
}
export function payload(employeeId, rows) {
  return {
    employeeId,
    payload: changes(rows).map((r) => ({
      mealId: r.mealId,
      breakfast: Number(r.newBreakfast),
      lunch: Number(r.newLunch),
      dinner: Number(r.newDinner),
    })),
  };
}
