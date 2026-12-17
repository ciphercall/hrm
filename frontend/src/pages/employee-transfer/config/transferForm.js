// ধাপভিত্তিক transfer form-এ কোন তথ্য লাগবে তা এখানে রাখা হয়।
export const groups = [
  {
    title: "Employee & current assignment",
    description: "Choose an employee and review their current assignment.",
    fields: [["employeeId", "Employee", "select", true]],
  },
  {
    title: "Transfer destination",
    description: "Set the company, team, sector and shift for the transfer.",
    fields: [
      ["companyId", "Company", "select", true],
      ["departmentId", "Department", "select", true],
      ["designationId", "Designation", "select"],
      ["sectorId", "Sector", "select", true],
      ["shiftId", "Shift", "select"],
    ],
  },
  {
    title: "Schedule & description",
    description: "Choose the effective date and explain the transfer.",
    fields: [
      ["transferDate", "Transfer date", "date", true],
      ["description", "Description", "textarea", true],
    ],
  },
];

// Create ও edit form-এর সব field একই খালি মান দিয়ে শুরু করে।
export const emptyTransferForm = () =>
  Object.fromEntries(
    [
      ...groups.flatMap((group) => group.fields.map((field) => field[0])),
      "crBy",
      "appBy",
      "status",
    ].map((key) => [key, ""])
  );
