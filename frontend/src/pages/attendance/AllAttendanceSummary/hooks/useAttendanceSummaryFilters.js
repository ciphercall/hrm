import { useMemo } from "react";

const pairs = (labels) => labels.map((label) => ({ value: label, label }));

// বর্তমান permissions ও choices অনুযায়ী filter definition সাজায়।
export default function useAttendanceSummaryFilters({
  filters,
  setFilters,
  choices,
  canSalary,
}) {
  return useMemo(() => {
    const definitions = [
      ["sector", "Sector", "select", choices.sectors],
      ["department", "Department", "select", choices.departments],
      [
        "designation",
        "Designation",
        "select",
        choices.designations.filter(
          (row) =>
            !filters.department ||
            !row.parent ||
            row.parent === filters.department
        ),
      ],
      [
        "facility",
        "Facility type",
        "select",
        pairs(["Officer", "Supervisor", "Worker"]),
      ],
      ["search", "Employee name", "text"],
      ["start", "From date", "date"],
      ["end", "To date", "date"],
      ["deduction", "Absent deduction", "number"],
      [
        "scope",
        "Attendance scope",
        "select",
        [
          { value: "all", label: "All sectors" },
          { value: "only_searched_sector", label: "Selected sector only" },
        ],
      ],
      [
        "unpaid",
        "Count unpaid in spent",
        "select",
        [
          { value: "1", label: "Yes" },
          { value: "0", label: "No" },
        ],
      ],
      ...(canSalary
        ? [
            [
              "salary",
              "Increment salary type",
              "select",
              [
                { value: "before", label: "Before increment salary" },
                { value: "after", label: "After increment salary" },
              ],
            ],
          ]
        : []),
    ];

    // Filter field value, placeholder ও dependency নিয়ম GlobalFilters-এ পাঠায়।
    return definitions.map(([key, label, type, options]) => ({
      key,
      label,
      type,
      options,
      value: filters[key],
      placeholder:
        type === "select"
          ? `All ${label.toLowerCase()}`
          : key === "search"
            ? "Search by name"
            : undefined,
      min: key === "deduction" ? 0 : key === "end" ? filters.start : undefined,
      max: key === "start" ? filters.end : undefined,
      onChange: (input) =>
        setFilters((current) => ({
          ...current,
          [key]: input,
          ...(key === "department" ? { designation: "" } : {}),
        })),
    }));
  }, [filters, setFilters, choices, canSalary]);
}
