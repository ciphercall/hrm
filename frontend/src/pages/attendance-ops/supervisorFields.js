import { sectorLabelOf } from "../../utils/sectorDisplay.js";

export const text = (value) =>
  value === null || value === undefined || value === "" ? "—" : String(value);
export const personLabel = (person) =>
  `${text(person?.name)} · ${text(person?.emp_id ?? person?.employeeId ?? person?.id)}`;
export const leaderName = (row) => text(row.leader?.name);
export const subordinateName = (row) => text(row.subordinate?.name);
export const sectorName = (row) => sectorLabelOf(row);
export const statusOptions = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];
export const defaults = () => ({
  sectorId: "",
  search: "",
  status: "",
  from: "",
  to: "",
});
export function filterAssignments(rows, filters) {
  const query = filters.search.trim().toLowerCase();
  return rows.filter(
    (row) =>
      (!filters.status || row.status === filters.status) &&
      (!filters.from ||
        (row.effectiveFrom &&
          String(row.effectiveFrom).slice(0, 10) >= filters.from)) &&
      (!filters.to ||
        (row.effectiveFrom &&
          String(row.effectiveFrom).slice(0, 10) <= filters.to)) &&
      (!query ||
        [
          personLabel(row.leader),
          personLabel(row.subordinate),
          sectorName(row),
          row.note,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query))
  );
}
export function employeeOptions(response) {
  return (response?.data || []).map((person) => ({
    value: String(person.employeeId),
    label: `${person.name} (${person.emp_id})`,
  }));
}
export function validateAssignment(form, response) {
  if (
    !form.sectorId ||
    !form.leaderEmployeeId ||
    !form.subordinateEmployeeIds.length
  )
    return "Select a sector, team leader and at least one subordinate.";
  const available = new Set(
    employeeOptions(response).map((option) => option.value)
  );
  const assigned = new Set(
    (response?.meta?.assignedSubordinateEmployeeIds || []).map(String)
  );
  if (
    !available.has(form.leaderEmployeeId) ||
    form.subordinateEmployeeIds.some((id) => !available.has(id))
  )
    return "Choose employees from the selected sector.";
  if (form.subordinateEmployeeIds.includes(form.leaderEmployeeId))
    return "The team leader cannot also be a subordinate.";
  if (form.subordinateEmployeeIds.some((id) => assigned.has(id)))
    return "An employee is already assigned. Refresh employee options before continuing.";
  if (
    ![
      form.sectorId,
      form.leaderEmployeeId,
      ...form.subordinateEmployeeIds,
    ].every((id) => Number.isSafeInteger(Number(id)) && Number(id) > 0)
  )
    return "Invalid sector or employee ID.";
  return "";
}
export function assignmentPayload(form) {
  return {
    sectorId: Number(form.sectorId),
    leaderEmployeeId: Number(form.leaderEmployeeId),
    subordinateEmployeeIds: [...new Set(form.subordinateEmployeeIds)].map(
      Number
    ),
    note: form.note,
  };
}
export const detailFields = [
  {
    key: "from",
    label: "Effective from",
    value: (row) => text(row.effectiveFrom),
  },
  {
    key: "to",
    label: "Effective to",
    value: (row) => text(row.effectiveTo || "Open"),
  },
  { key: "note", label: "Note", value: (row) => text(row.note) },
];
export const pdfColumns = [
  {
    key: "leader",
    label: "Team leader",
    width: "20%",
    fields: [
      { key: "leaderName", label: "Name", value: (row) => leaderName(row) },
      { key: "leaderId", label: "Employee ID", value: (row) => text(row.leader?.emp_id ?? row.leader?.employeeId ?? row.leader?.id) },
    ],
    lines: (row) => [
      leaderName(row),
      text(row.leader?.emp_id ?? row.leader?.employeeId ?? row.leader?.id),
    ],
  },
  {
    key: "subordinate",
    label: "Subordinate",
    width: "20%",
    fields: [
      { key: "subordinateName", label: "Name", value: (row) => subordinateName(row) },
      { key: "subordinateId", label: "Employee ID", value: (row) => text(row.subordinate?.emp_id ?? row.subordinate?.employeeId ?? row.subordinate?.id) },
    ],
    lines: (row) => [
      subordinateName(row),
      text(
        row.subordinate?.emp_id ??
          row.subordinate?.employeeId ??
          row.subordinate?.id
      ),
    ],
  },
  {
    key: "sector",
    label: "Sector / Schedule",
    width: "20%",
    fields: [
      { key: "sector", label: "Sector", value: (row) => sectorName(row) },
      { key: "effectiveFrom", label: "Effective from", value: (row) => text(row.effectiveFrom) },
      { key: "effectiveTo", label: "Effective to", value: (row) => row.effectiveTo ? text(row.effectiveTo) : "Open" },
    ],
    lines: (row) => [
      sectorName(row),
      text(row.effectiveFrom),
      row.effectiveTo ? text(row.effectiveTo) : "Open",
    ],
  },
  {
    key: "note",
    label: "Note",
    width: "22%",
    value: (row) => text(row.note),
  },
  {
    key: "status",
    label: "Status",
    width: "18%",
    value: (row) => text(row.status),
  },
].map((column) => ({
  paddingHorizontal: 5,
  paddingVertical: 4,
  ...column,
}));
