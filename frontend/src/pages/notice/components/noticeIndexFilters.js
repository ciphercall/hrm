import { types, statusOptions } from "../noticeFields";

// Filter component-এর জন্য label, value ও date bounds-সহ field config তৈরি করে।
export default function createNoticeFilterFields({
  departments,
  filters,
  setFilters,
}) {
  return [
    ["noticeId", "Notice ID", "text"],
    ["name", "Notice title", "text"],
    ["type", "Notice type", "select", types],
    ["department", "Department", "select", departments],
    ["status", "Status", "select", statusOptions],
    ["start", "From date", "date"],
    ["end", "To date", "date"],
  ].map(([key, label, type, options]) => ({
    key,
    label,
    type,
    options,
    value: filters[key],
    placeholder:
      type === "select"
        ? `All ${label.toLowerCase()}s`
        : key === "noticeId"
          ? "Enter notice ID"
          : "Search by title",
    min: key === "end" ? filters.start : undefined,
    max: key === "start" ? filters.end : undefined,
    onChange: (input) =>
      setFilters((current) => ({ ...current, [key]: input })),
  }));
}
