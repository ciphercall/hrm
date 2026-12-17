import React from "react";
import WorkerActionMenu from "./WorkerActionMenu";
import ContractualWorkerService from "@/services/ContractualWorkerService";
import { StatusCell } from "../ContractCommon";
import { dateLabel, money, text } from "../contractFields";

export default function workerTableColumns(refresh) {
  return [
    {
      name: "Worker",
      width: "14%",
      minWidth: "155px",
      sortable: true,
      selector: (row) => row.name || row.conWorkerId,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{text(row.name)}</strong>
          <small>{row.conWorkerId || `#${row.id}`}</small>
        </div>
      ),
    },
    {
      name: "Contact",
      width: "12%",
      minWidth: "140px",
      sortable: true,
      selector: (row) => row.mobile,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{text(row.mobile)}</strong>
          <small>{text(row.address)}</small>
        </div>
      ),
    },
    {
      name: "Worker type",
      width: "9%",
      minWidth: "110px",
      sortable: true,
      selector: (row) => row.workerType,
      cell: (row) => text(row.workerType),
    },
    {
      name: "Payment terms",
      width: "11%",
      minWidth: "130px",
      selector: (row) => row.paymentAmount,
      sortable: true,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{money(row.paymentAmount)}</strong>
          <small>{text(row.paymentCycle)}</small>
        </div>
      ),
    },
    {
      name: "Joining date",
      width: "8%",
      minWidth: "110px",
      selector: (row) => row.joinDate,
      sortable: true,
      cell: (row) => dateLabel(row.joinDate),
    },
    {
      name: "Referred by",
      width: "8%",
      minWidth: "110px",
      selector: (row) => row.referBy,
      cell: (row) => text(row.referBy),
    },
    {
      name: "Note",
      width: "14%",
      minWidth: "150px",
      selector: (row) => row.note,
      cell: (row) => (
        <span className="worker-table-note">{text(row.note)}</span>
      ),
    },
    {
      name: "Created / approved",
      width: "10%",
      minWidth: "155px",
      cell: (row) => (
        <div className="employee-cell">
          <small>Created: {text(row.crBy)}</small>
          <small>Approved: {text(row.appBy)}</small>
        </div>
      ),
    },
    {
      name: "Status",
      width: "8%",
      minWidth: "100px",
      cell: (row) => (
        <StatusCell
          kind="contractualWorker"
          service={ContractualWorkerService}
          details={row}
          onSuccess={refresh}
        />
      ),
    },
    {
      name: "Actions",
      width: "6%",
      minWidth: "70px",
      cell: (row) => <WorkerActionMenu row={row} onSuccess={refresh} />,
    },
  ];
}
