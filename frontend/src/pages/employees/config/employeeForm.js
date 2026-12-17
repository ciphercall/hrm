import { employeeContent } from "./content";

const { steps } = employeeContent.form;

/** সব employee form field-এর জন্য খালি মান তৈরি করে। */
export function emptyEmployeeForm() {
  const keys = steps.flatMap((step) => step.fields.map(([key]) => key));
  return Object.fromEntries(
    [...keys, "candidateCode", "status"].map((key) => [key, ""])
  );
}

/** API date value date input-এর format-এ আনে; অন্য value যেমন আছে তেমন রাখে। */
export function normalizeEmployeeValue(key, value) {
  return ["dob", "doj"].includes(key)
    ? String(value || "").slice(0, 10)
    : (value ?? "");
}
