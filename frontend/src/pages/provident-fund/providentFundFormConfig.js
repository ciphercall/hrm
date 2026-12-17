// Edit এবং withdrawal mode-এর ধাপ, বর্ণনা ও input নির্ধারণ করে।
export const editGroups = [
  {
    title: "Employee & dates",
    description: "Review the employee and fund schedule.",
    fields: [
      ["employeeId", "Employee", "select", true],
      ["doj", "Joining date", "date", true],
      ["startDate", "Fund start date", "date", true],
      ["addDate", "Added date", "date", true],
    ],
  },
  {
    title: "Salary & contribution",
    description: "Set the salary basis and provident fund contribution rate.",
    fields: [
      ["basicSalary", "Basic salary", "number", true],
      ["grossSalary", "Gross salary", "number", true],
      ["percentPf", "PF percentage", "number", true],
      ["wDraw", "Withdrawal date", "date"],
    ],
  },
  {
    title: "Review & save",
    description: "Check the fund information before updating.",
    fields: [],
  },
];
export const withdrawGroups = [
  {
    title: "Employee & balance",
    description: "Select the employee and load their current fund balance.",
    fields: [["employeeId", "Employee", "select", true]],
  },
  {
    title: "Withdrawal & profit",
    description: "Set the withdrawal date and profit percentage.",
    fields: [
      ["wdrDate", "Withdrawal date", "date", true],
      ["profit", "Profit percentage", "number", true],
    ],
  },
  {
    title: "Review & withdraw",
    description: "Check the balances and confirm the withdrawal.",
    fields: [],
  },
];
