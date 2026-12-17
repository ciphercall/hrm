import React from "react";
import { money, monthLabel, value } from "../payrollFields";
import { sectorLabelOf } from "../../../utils/sectorDisplay.js";

// Bank list table-இன் visible account, salary மற்றும் receivable columns தருகிறது।
export default function useBankPayrollColumns() {
  return [
    {
      name: "Sector & Month",
      width: "14%",
      sortable: true,
      selector: (row) => sectorLabelOf(row),
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(sectorLabelOf(row))}</strong>
          <small>{monthLabel(row.month)}</small>
        </div>
      ),
    },
    {
      name: "Account holder",
      width: "18%",
      sortable: true,
      selector: (row) => row.accountHolder,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(row.accountHolder)}</strong>
          <small>{value(row.paymentMethod)}</small>
        </div>
      ),
    },
    {
      name: "Bank & Branch",
      width: "16%",
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(row.bankName)}</strong>
          <small>{value(row.bankBranch)}</small>
        </div>
      ),
    },
    {
      name: "Account & Routing",
      width: "20%",
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(row.accountNo)}</strong>
          <small>Routing {value(row.routingNo)}</small>
        </div>
      ),
    },
    {
      total: { Gross: "sGross", Basic: "basics" },
      name: "Salary",
      width: "18%",
      cell: (row) => (
        <div className="employee-cell">
          <strong>Gross {money(row.sGross)}</strong>
          <small>Basic {money(row.basics)}</small>
        </div>
      ),
    },
    {
      total: true,
      name: "Net receivable",
      width: "14%",
      sortable: true,
      selector: (row) => Number(row.netReceivable),
      cell: (row) => <strong>{money(row.netReceivable)}</strong>,
    },
  ];
}
