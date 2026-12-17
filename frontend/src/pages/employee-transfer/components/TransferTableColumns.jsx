import React from "react";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import TransferActionMenu from "@/components/encaps/employeetransfers/TransferActionMenu";
import UpdateEmployeeTransferStatus from "@/components/encaps/employeetransfers/UpdateEmployeeTransferStatus";
import {
  dateLabel,
  employeeName,
  relationName,
  value,
} from "../transferFields";

// Table columns আলাদা রাখায় index page-এ data fetching ও layout সহজে পড়া যায়।
export default function createTransferTableColumns(refresh) {
  return [
    {
      name: "Employee",
      width: "16%",
      sortable: true,
      selector: employeeName,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{employeeName(row)}</strong>
          <small>Transfer #{row.id}</small>
          <small>{value(row.employee?.emp_id)}</small>
        </div>
      ),
    },
    {
      name: "Company",
      width: "14%",
      sortable: true,
      selector: (row) => relationName(row, "company"),
      cell: (row) => (
        <div className="employee-cell">
          {value(relationName(row, "company"))}
        </div>
      ),
    },
    {
      name: "Team & Role",
      width: "11%",
      sortable: true,
      selector: (row) => relationName(row, "designation"),
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(relationName(row, "designation"))}</strong>
          <small>{value(relationName(row, "department"))}</small>
        </div>
      ),
    },
    {
      name: "Destination",
      width: "11%",
      sortable: true,
      selector: (row) => relationName(row, "sector"),
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(relationName(row, "sector"))}</strong>
        </div>
      ),
    },
    {
      name: "Shift",
      width: "10%",
      sortable: true,
      selector: (row) => relationName(row, "shift"),
      cell: (row) => value(relationName(row, "shift")),
    },
    {
      name: "Transfer date",
      width: "9%",
      sortable: true,
      selector: (row) => row.transferDate,
      cell: (row) => <strong>{dateLabel(row.transferDate)}</strong>,
    },
    {
      name: "Description",
      width: "15%",
      sortable: true,
      selector: (row) => row.description,
      cell: (row) => (
        <div className="employee-cell">{value(row.description)}</div>
      ),
    },
    {
      name: "Status / Owner",
      width: "10%",
      cell: (row) => (
        <div className="employee-cell">
          <div
            className="global-table-status"
            data-status={String(row.status || "").toLowerCase()}
          >
            <Renderer
              permissions={[permissions.employeeTransfer.approved]}
              status={row.status}
            >
              <UpdateEmployeeTransferStatus
                details={row}
                label={row.status}
                onSuccess={refresh}
              />
            </Renderer>
          </div>
          <small>By {value(row.crBy)}</small>
          <small>Approved by {value(row.appBy)}</small>
        </div>
      ),
    },
    {
      name: "Actions",
      width: "4%",
      cell: (row) => <TransferActionMenu row={row} onSuccess={refresh} />,
    },
  ];
}
