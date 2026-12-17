import { employeeName, money, value, dateLabel, personName } from "./payrollFields";

const column = (key, label, width, format = money) => ({
  key,
  label,
  width,
  primary: false,
  fontSize: 6.2,
  paddingHorizontal: 1,
  paddingVertical: 2,
  lines: (row) => [format(row[key])],
  total: (rows) =>
    format(
      rows.reduce((sum, row) => sum + (Number(row[key]) || 0), 0)
    ),
  fields: [{ key, label, value: (row) => format(row[key]) }],
});

const input = (key, label, width) => column(key, label, width);

// Keep employee identity together and show every payroll amount in its own
// column so the generated table and print preview use the same layout.
export const pdfColumns = [
  {
    key: "sn",
    label: "SN",
    width: "2.5%",
    align: "center",
    primary: false,
    fontSize: 6.2,
    paddingHorizontal: 1,
    paddingVertical: 2,
    lines: (row) => [row._sn],
    fields: [{ key: "sn", label: "Serial number", value: (row) => row._sn }],
  },
  {
    key: "employeeInfo",
    label: "Employee Info",
    width: "13%",
    totalLabel: true,
    fontSize: 6.2,
    paddingHorizontal: 2,
    paddingVertical: 2,
    lineLabels: ["Name", "Employee ID", "Designation", "Payment", "Joined"],
    lines: (row) => [
      employeeName(row),
      value(row.employee?.emp_id),
      value(row.designation),
      value(row.paymentMethod),
      `Joined ${dateLabel(row.doj)}`,
    ],
  },
  column("basics", "Basic", "3.5%"),
  column("houses", "House", "3.5%"),
  column("medicals", "Medical", "3.5%"),
  column("foods", "Food", "3%"),
  column("sGross", "Gross", "3.5%"),
  column("presentDays", "Present", "3%", value),
  column("leaves", "Leave", "3%", value),
  column("holidays", "Holiday", "3%", value),
  column("holidayDuty", "Holiday duty", "3.5%", value),
  column("absentDays", "Absent", "3%", value),
  column("absenceDeduction", "Abs. Deduction", "3.8%"),
  column("providentFund", "Provident Fund", "3.8%"),
  column("netSalary", "Net Salary", "3.8%"),
  input("tax", "Tax", "2.8%"),
  input("serviceBill", "Service Bill", "3%"),
  column("loan", "Loan", "2.8%"),
  input("punishment", "Punishment", "3.2%"),
  input("others", "Other deductions", "3.5%"),
  input("messDeposit", "Mess deposit", "3%"),
  column("netPay", "Net Pay", "3.8%"),
  column("mess", "Meal Cost", "3.2%"),
  column("othersPayable", "Other payable", "3.5%"),
  input("adjustment", "Adjustment", "3%"),
  column("netReceivable", "Net receivable", "3.8%"),
  {
    key: "approvalOwners",
    label: "Created by / Approved by",
    width: "9%",
    primary: false,
    fontSize: 6.2,
    paddingHorizontal: 1,
    paddingVertical: 2,
    lines: (row) => [
      `Created by ${personName(row.crBy)}`,
      `Approved by ${personName(row.appBy)}`,
    ],
    fields: [
      {
        key: "crBy",
        label: "Created by",
        value: (row) => `Created by ${personName(row.crBy)}`,
      },
      {
        key: "appBy",
        label: "Approved by",
        value: (row) => `Approved by ${personName(row.appBy)}`,
      },
    ],
  },
  column("note", "Note", "7%", value),
  {
    key: "signature",
    label: "Sign",
    width: "5.5%",
    signature: true,
    required: true,
    signatureHeight: 48,
    primary: false,
    fontSize: 6.2,
    paddingHorizontal: 1,
    paddingVertical: 2,
    lines: () => [""],
    fields: [{ key: "signature", label: "Signature", value: () => "" }],
  },
];
