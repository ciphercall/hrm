import { useMemo } from "react";

// Filter state থেকে GlobalFilters-এ ব্যবহারের field definition বানায়।
export default function useTeamAttendanceFilters({
  draft,
  setDraft,
  sectors,
  employees,
  employeeLoading,
}) {
  return useMemo(
    () =>
      [
        {
          key: "sectorId",
          label: "Sector",
          type: "select",
          placeholder: "All accessible sectors",
          options: sectors,
        },
        {
          key: "employeeId",
          label: "Employee",
          type: "select",
          placeholder: employeeLoading
            ? "Loading employees…"
            : "All employees in scope",
          options: employees,
          disabled: employeeLoading,
        },
        { key: "dateFrom", label: "From date", type: "date" },
        { key: "dateTo", label: "To date", type: "date" },
        { key: "officeStart", label: "Office start", type: "time" },
        {
          key: "toleranceMinutes",
          label: "Tolerance (minutes)",
          type: "number",
          min: 0,
          max: 720,
        },
      ].map((field) => ({
        ...field,
        value: draft[field.key],
        onChange: (value) =>
          setDraft((current) => ({
            ...current,
            [field.key]: value,
            ...(field.key === "sectorId" ? { employeeId: "" } : {}),
          })),
      })),
    [draft, setDraft, sectors, employees, employeeLoading]
  );
}
