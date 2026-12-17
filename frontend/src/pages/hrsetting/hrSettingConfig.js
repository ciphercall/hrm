// HR setting form ও table-এর status options এবং numeric field labels রাখে.
export const statuses = [
  { value: "approved", label: "Approved" },
  { value: "declined", label: "Declined" },
  { value: "pending", label: "Pending" },
];
export const numericFields = [
  ["loanInt", "Loan interest"],
  ["pfInterest", "PF interest"],
  ["totalHoliday", "Total holiday"],
  ["workerOverTimeRate", "Worker overtime rate"],
  ["officerOverTimeRate", "Officer overtime rate"],
  ["guestMealRate", "Guest meal rate"],
  ["workerMealRate", "Worker meal rate"],
  ["hOfficeEmpMealRate", "Head office meal rate"],
  ["pfProfit", "PF profit"],
  ["messDepositAmount", "Mess deposit amount"],
  ["probationPeriod", "Probation period"],
];

/** Produces a stable record label for status and delete dialogs. */
export const settingName = (row) => `HR setting #${row?.id ?? ""}`;

/** Converts empty values to the dash used in the table and print report. */
export const displayValue = (value) =>
  value == null || value === "" ? "—" : String(value);

/** Builds a searchable field definition from current draft filter state. */
export function filterFields(draft, setDraft) {
  return [
    {
      key: "search",
      label: "Search HR settings",
      placeholder: "Search ID, notes, rates or creator",
    },
    {
      key: "status",
      label: "Status",
      type: "select",
      placeholder: "All statuses",
      options: statuses,
    },
  ].map((field) => ({
    ...field,
    value: draft[field.key],
    onChange: (value) =>
      setDraft((current) => ({ ...current, [field.key]: value })),
  }));
}

/** Filters by ID, notes, creator, numeric rates, and selected status. */
export function filterRows(rows, query) {
  const term = query.search.trim().toLowerCase();
  return rows.filter(
    (row) =>
      (!term ||
        [
          row.id,
          row.others,
          row.note,
          row.crBy,
          ...numericFields.map(([key]) => row[key]),
        ].some((value) =>
          String(value ?? "")
            .toLowerCase()
            .includes(term)
        )) &&
      (!query.status || String(row.status || "").toLowerCase() === query.status)
  );
}
