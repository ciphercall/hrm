import { statusOptions } from "../incrementFields";

// GlobalFilters-এর field config তৈরি করে এবং date range সীমা ধরে রাখে।
export default function createIncrementFilterFields({
  employees,
  sectors,
  filters,
  setFilters,
}) {
  return [
    ["employee", "Employee", "select", employees],
    ["sector", "Sector", "select", sectors],
    ["status", "Status", "select", statusOptions],
    ["start", "From date", "date"],
    ["end", "To date", "date"],
  ].map(([key, label, type, options]) => ({
    key,
    label,
    type,
    options,
    value: filters[key],
    placeholder: `All ${label.toLowerCase()}s`,
    min: key === "end" ? filters.start : undefined,
    max: key === "start" ? filters.end : undefined,
    onChange: (input) =>
      setFilters((current) => ({ ...current, [key]: input })),
  }));
}
