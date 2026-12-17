import { employeeName, money, value } from "./providentFundFields";
import { monthLabel, personName } from "./providentFundFields";

// Print report-এর জন্য contribution ও balance-কে সংক্ষিপ্ত কলামে সাজায়।
export const pdfColumns = [
  {
    key: "employee",
    label: "Employee / Month",
    width: "24%",
    lines: (row) => [
      employeeName(row),
      value(row.employee?.emp_id),
      monthLabel(row.month),
    ],
  },
  {
    key: "opening",
    label: "Opening",
    width: "18%",
    lines: (row) => [
      `Balance ${money(row.openingBalance)}`,
      `Interest ${money(row.openingBalanceInterest)}`,
    ],
  },
  {
    key: "monthly",
    label: "Monthly contribution",
    width: "18%",
    lines: (row) => [
      `Amount ${money(row.monthlyPfAmount)}`,
      `Interest ${money(row.monthlyPfInetrest ?? row.monthlyPfInterest)}`,
    ],
  },
  {
    key: "closing",
    label: "Closing",
    width: "22%",
    lines: (row) => [
      `Balance ${money(row.closingBalance)}`,
      `Profit ${money(row.closingBalanceProfit)}`,
      `Total ${money(row.closingBalanceWithProfit)}`,
    ],
  },
  {
    key: "status",
    label: "Status / Approval",
    width: "18%",
    status: true,
    lines: (row) => [
      value(row.status),
      `By ${personName(row.crBy)}`,
      `Approved ${personName(row.appBy)}`,
    ],
  },
].map((column) => ({ ...column, fontSize: 9 }));
