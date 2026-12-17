// Increment form-এর ধাপ ও field-এর সংজ্ঞা একই জায়গায় রাখে।
export const groups = [
  {
    title: "Employee & assignment",
    description:
      "Select the employee and review the company, sector and designation.",
    fields: [
      ["employeeId", "Employee", "select", true],
      ["currDeg", "Current designation", "text", false, true],
      ["newDeg", "New designation", "select"],
      ["companyId", "Company", "select", true],
      ["sectorId", "Sector", "select", true],
      ["jDate", "Joining date", "date", false, true],
    ],
  },
  {
    title: "Salary & schedule",
    description: "Set the increment amount, effective date and notes.",
    fields: [
      ["incTitle", "Increment title", "text", true],
      ["incDate", "Increment date", "date", true],
      ["currSalary", "Current salary", "number", true, true],
      ["incAmount", "Increment amount", "number", true],
      ["totalSalary", "New salary", "number", true, true],
      ["serviceBill", "Service amount", "number"],
      ["incNote", "Increment note", "textarea"],
    ],
  },
  {
    title: "Review & save",
    description:
      "Check the employee assignment and salary changes before saving.",
    fields: [],
  },
];
