import React from "react";
import {
  employeeName,
  snapshot,
  value,
  dateLabel,
  money,
  person,
  collapseDetailFields,
} from "../ledgerFields";

// Expanded ledger record-এর snapshot fields দেখায়।
export function LedgerExpanded({ data }) {
  return (
    <div className="ledger-expanded">
      {collapseDetailFields.map((field) => (
        <div key={field.key}>
          <strong>{field.label}</strong>
          <p>{field.value(data)}</p>
        </div>
      ))}
    </div>
  );
}
// Employee/transfer/increment snapshot-সহ facility ledger columns দেয়।
export default function useLedgerColumns() {
  return [
    {
      name: "Employee",
      width: "22%",
      sortable: true,
      selector: employeeName,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{employeeName(row)}</strong>
          <small>Ledger #{row.id}</small>
        </div>
      ),
    },
    {
      name: "Transfer",
      width: "9%",
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(row.transferId)}</strong>
          <small>{dateLabel(row.transferDate)}</small>
        </div>
      ),
    },
    {
      name: "Increment",
      width: "9%",
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(row.incrementId)}</strong>
          <small>{dateLabel(row.incrementDate)}</small>
        </div>
      ),
    },
    {
      name: "Company",
      width: "12%",
      selector: (row) => snapshot(row).companyName,
      cell: (row) => <span>{value(snapshot(row).companyName)}</span>,
    },
    {
      name: "Shift",
      width: "10%",
      selector: (row) => snapshot(row).shiftName,
      cell: (row) => <span>{value(snapshot(row).shiftName)}</span>,
    },
    {
      total: { Gross: (row) => snapshot(row).sGross },
      name: "Facility snapshot",
      width: "20%",
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(snapshot(row).sectorName)}</strong>
          <small>
            {value(snapshot(row).designationName)} ·{" "}
            {value(snapshot(row).departmentName)}
          </small>
          <small>
            Gross{" "}
            {snapshot(row).sGross == null ? "—" : money(snapshot(row).sGross)}
          </small>
        </div>
      ),
    },
    {
      name: "Status / Creator",
      width: "15%",
      cell: (row) => (
        <div className="employee-cell">
          <span
            className="global-table-status"
            data-status={String(row.status || "")
              .trim()
              .toLowerCase()}
          >
            <span className="btn">{value(row.status)}</span>
          </span>
          <small>By {person(row.crBy)}</small>
        </div>
      ),
    },
  ];
}
