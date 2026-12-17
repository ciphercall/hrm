// Designation filter, print ও display-এর shared field definitions রাখে।
export const statuses = [
  { value: "approved", label: "Approved" },
  { value: "declined", label: "Declined" },
];
export const facilityTypes = [
  { value: "Officer", label: "Officer" },
  { value: "Supervisor", label: "Supervisor" },
  { value: "Worker", label: "Worker" },
  { value: "HeadOffice", label: "Head office" },
];
export const emptyFilters = () => ({
  name: "",
  departmentId: "",
  facilityType: "",
  status: "",
});
export const text = (value) =>
  value == null || value === "" ? "—" : String(value);
export const designationName = (row) =>
  row?.name || `Designation #${row?.id ?? ""}`;

export const pdfColumns = [
  {
    key: "designation",
    label: "Designation",
    width: "22%",
    lines: (row) => [designationName(row), `ID: ${text(row.id)}`],
  },
  {
    key: "department",
    label: "Department",
    width: "18%",
    lines: (row) => [text(row.department?.name)],
  },
  {
    key: "leave",
    label: "Leave days",
    width: "12%",
    lines: (row) => [text(row.leaveCount)],
  },
  {
    key: "facility",
    label: "Facility type",
    width: "16%",
    lines: (row) => [text(row.facilityType)],
  },
  {
    key: "description",
    label: "Description",
    width: "22%",
    lines: (row) => [text(row.description)],
  },
  {
    key: "status",
    label: "Status",
    width: "10%",
    lines: (row) => [text(row.status)],
  },
];
export const detailFields = pdfColumns.map((column) => ({
  label: column.label,
  value: (row) => column.lines(row).join(" · "),
}));
