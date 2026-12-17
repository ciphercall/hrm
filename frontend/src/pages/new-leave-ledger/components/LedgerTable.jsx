import React from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import TableActionMenu from "@/components/ui/TableActionMenu";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import {
  dateLabel,
  employeeLabel,
  employeeName,
  leaveType,
  text,
  totalDays,
} from "../ledgerFields";

// Employee, transaction, days, reference, notes এবং row action render করে।
export default function LedgerTable({ model, reduced }) {
  const columns = [
    {
      name: "Employee",
      sortable: true,
      selector: employeeName,
      cell: (row) => (
        <div>
          <strong>{employeeName(row)}</strong>
          <p>
            {text(row.employee?.emp_id)} · Ledger #{row.id}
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
      name: "Transaction",
      sortable: true,
      selector: (row) => row.trxDate,
      cell: (row) => (
        <div>
          <strong>{dateLabel(row.trxDate)}</strong>
          <p>{text(row.trxType)}</p>
        </div>
      ),
    },
    {
      total: true,
      name: "Days",
      sortable: true,
      selector: (row) => row.days,
      cell: (row) => (
        <strong
          className={Number(row.days) < 0 ? "ledger-negative" : "ledger-days"}
        >
          {text(row.days)}
        </strong>
      ),
    },
    {
      name: "Reference",
      cell: (row) => (
        <div>
          {text(row.refTable)}
          <p>ID {text(row.refId)}</p>
        </div>
      ),
    },
    {
      name: "Note / Creator",
      cell: (row) => (
        <div>
          {text(row.note)}
          <p>By {text(row.crBy)}</p>
        </div>
      ),
    },
    {
      name: "Actions",
      width: "85px",
      cell: (row) => (
        <Renderer permissions={[permissions.newLeaveLedger.read]}>
          <TableActionMenu
            label={"Actions for " + employeeLabel(row)}
            items={[
              {
                label: "View",
                icon: "heroicons:eye",
                onClick: () => {
                  model.setSelected(row);
                  window.scrollTo({
                    top: 0,
                    behavior: reduced ? "instant" : "smooth",
                  });
                },
              },
            ]}
          />
        </Renderer>
      ),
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
      title="Leave Ledger Overview"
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
            <strong>{model.report.rows.length}</strong> Ledgers on this page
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
