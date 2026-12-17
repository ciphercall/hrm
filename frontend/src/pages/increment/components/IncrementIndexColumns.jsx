import React from "react";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import IncrementActionMenu from "@/components/encaps/increments/IncrementActionMenu";
import UpdateIncrementStatus from "@/components/encaps/increments/UpdateIncrementStatus";
import {
  incrementName,
  employeeName,
  money,
  value,
  dateLabel,
} from "../incrementFields";
import { sectorLabelOf } from "../../../utils/sectorDisplay.js";

// Increment table-এর column content ও approval permission এখানে সাজায়।
export default function createIncrementColumns(refresh) {
  return [
    {
      name: "Company",
      minWidth: "175px",
      sortable: true,
      selector: (row) => row.company?.nameEn,
      cell: (row) => value(row.company?.nameEn),
    },
    {
      name: "Employee & Increment",
      minWidth: "285px",
      sortable: true,
      selector: employeeName,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{employeeName(row)}</strong>
          <small>
            {value(row.employee?.emp_id)} · {incrementName(row)}
          </small>
        </div>
      ),
    },
    {
      name: "Sector & Role",
      minWidth: "270px",
      sortable: true,
      selector: (row) => row.sector?.name,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{sectorLabelOf(row.sector)}</strong>
          <small>
            {value(row.currDeg)} → {value(row.designation?.name)}
          </small>
        </div>
      ),
    },
    {
      total: {
        Increment: "incAmount",
        Current: "currSalary",
        New: "totalSalary",
        Service: "serviceBill",
      },
      name: "Salary change",
      minWidth: "250px",
      sortable: true,
      selector: (row) => Number(row.incAmount),
      cell: (row) => (
        <div className="employee-cell">
          <strong>
            {money(row.currSalary)} → {money(row.totalSalary)}
          </strong>
          <small>
            Increment {money(row.incAmount)} · Service {money(row.serviceBill)}
          </small>
        </div>
      ),
    },
    {
      name: "Schedule",
      minWidth: "185px",
      sortable: true,
      selector: (row) => row.incDate,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{dateLabel(row.incDate)}</strong>
          <small>Joined {dateLabel(row.jDate)}</small>
        </div>
      ),
    },
    {
      name: "Handled by",
      minWidth: "200px",
      cell: (row) => (
        <div className="employee-cell">
          <small>Created: {value(row.crBy)}</small>
          <small>Approved: {value(row.appBy)}</small>
        </div>
      ),
    },
    {
      name: "Note",
      minWidth: "220px",
      cell: (row) => value(row.incNote),
    },
    {
      name: "Status",
      width: "120px",
      minWidth: "120px",
      cell: (row) => (
        <div
          className="global-table-status"
          data-status={String(row.status).toLowerCase()}
        >
          <Renderer
            permissions={[permissions.increment.approved]}
            status={row.status}
          >
            <UpdateIncrementStatus
              details={row}
              label={row.status}
              onSuccess={refresh}
            />
          </Renderer>
        </div>
      ),
    },
    {
      name: "Actions",
      width: "80px",
      cell: (row) => <IncrementActionMenu row={row} onSuccess={refresh} />,
    },
  ];
}
