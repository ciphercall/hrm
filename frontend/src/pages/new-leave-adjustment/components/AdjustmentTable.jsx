import React from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import AdjustmentActions, { AdjustmentStatus } from "../AdjustmentActions";
import { employeeName, leaveType, text, totalDays } from "../adjustmentFields";

// Employee, balance change, approval controls এবং pagination table-এ সাজায়।
export default function AdjustmentTable({ model }) {
  const columns = [
    {
      name: "Employee",
      sortable: true,
      selector: employeeName,
      cell: (row) => (
        <div>
          <strong>{employeeName(row)}</strong>
          <p>
            {text(row.employee?.emp_id)} · Adjustment #{row.id}
          </p>
        </div>
      ),
    },
    {
      name: "Leave year / Type",
      cell: (row) => (
        <div>
          <strong>{text(row.newLeaveYear?.year)}</strong>
          <p>{leaveType(row)}</p>
        </div>
      ),
    },
    {
      total: true,
      name: "Adjustment days",
      sortable: true,
      selector: (row) => row.adjustmentDays,
      cell: (row) => (
        <strong
          className={
            Number(row.adjustmentDays) < 0
              ? "adjustment-negative"
              : "adjustment-days"
          }
        >
          {text(row.adjustmentDays)}
        </strong>
      ),
    },
    {
      name: "Reason / Adjusted by",
      cell: (row) => (
        <div>
          {text(row.reason)}
          <p>Adjusted by {text(row.adjustedBy)}</p>
        </div>
      ),
    },
    {
      name: "Status / Approval",
      cell: (row) => (
        <div>
          <Renderer
            permissions={[permissions.newLeaveAdjustment.approved]}
            status={row.status}
          >
            <AdjustmentStatus details={row} onSuccess={model.retry} />
          </Renderer>
          <p>By {text(row.crBy)}</p>
          <p>Approved by {text(row.appBy)}</p>
        </div>
      ),
    },
    {
      name: "Actions",
      width: "85px",
      cell: (row) => <AdjustmentActions row={row} onSuccess={model.retry} />,
    },
  ];
  const employees = new Set(
    model.report.rows
      .map((row) => row.employee?.id ?? row.employee?.emp_id)
      .filter((id) => id != null)
  ).size;
  return (
    <GlobalTable
      showColumnTotals
      title="Leave Adjustment Overview"
      description="Totals below cover the displayed page."
      columns={columns}
      data={model.report.rows}
      loading={model.loading}
      totalRows={model.report.total}
      currentPage={model.report.page}
      rowsPerPage={model.report.limit}
      rowsPerPageOptions={[50, 100, 150, 200]}
      onPageChange={(next) => {
        model.setPage(next);
        model.retry();
      }}
      onRowsPerPageChange={(next) => {
        model.setLimit(next);
        model.setPage(1);
        model.retry();
      }}
      summary={
        <>
          <span>
            <strong>{model.report.rows.length}</strong> Adjustments on this page
          </span>
          <span>
            <strong>{totalDays(model.report.rows)}</strong> Total days
          </span>
          <span>
            <strong>{employees}</strong> Employees
          </span>
        </>
      }
    />
  );
}
