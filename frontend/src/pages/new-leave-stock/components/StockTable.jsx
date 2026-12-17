import React from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import TableActionMenu from "@/components/ui/TableActionMenu";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import {
  employeeLabel,
  employeeName,
  leaveType,
  quantities,
  text,
  dateLabel,
  totals,
} from "../stockFields";

// Stock values, row action, pagination এবং displayed-page totals সাজায়।
export default function StockTable({ model, reduced }) {
  const { report, loading, setSelected, retry, setPage, setLimit } = model;
  const columns = [
    {
      name: "Employee",
      sortable: true,
      selector: employeeName,
      cell: (row) => (
        <div>
          <strong>{employeeName(row)}</strong>
          <p>
            {text(row.employee?.emp_id)} · Stock #{row.id}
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
      name: "Last updated",
      sortable: true,
      selector: (row) => row.lastUpdated,
      cell: (row) => dateLabel(row.lastUpdated),
    },
    ...quantities.map((key) => ({
      total: true,
      name: key[0].toUpperCase() + key.slice(1),
      sortable: true,
      selector: (row) => row[key],
      cell: (row) => (
        <span
          className={
            "stock-quantity" + (Number(row[key]) < 0 ? " is-negative" : "")
          }
          data-kind={key}
        >
          {text(row[key])}
        </span>
      ),
    })),
    {
      name: "Actions",
      width: "85px",
      cell: (row) => (
        <Renderer permissions={[permissions.newLeaveStock.read]}>
          <TableActionMenu
            label={"Actions for " + employeeLabel(row)}
            items={[
              {
                label: "View",
                icon: "heroicons:eye",
                onClick: () => {
                  setSelected(row);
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
  const sums = totals(report.rows);
  return (
    <GlobalTable
      showColumnTotals
      title="Leave Stock Overview"
      description="Totals below cover the displayed page."
      columns={columns}
      data={report.rows}
      loading={loading}
      totalRows={report.total}
      currentPage={report.page}
      rowsPerPage={report.limit}
      rowsPerPageOptions={[50, 100, 150, 200]}
      onPageChange={(next) => {
        setPage(next);
        retry();
      }}
      onRowsPerPageChange={(next) => {
        setLimit(next);
        setPage(1);
        retry();
      }}
      summary={
        <>
          <span>
            <strong>{report.rows.length}</strong> Stocks on this page
          </span>
          {quantities.map((key) => (
            <span key={key}>
              <strong>{sums[key]}</strong> {key[0].toUpperCase() + key.slice(1)}
            </span>
          ))}
        </>
      }
    />
  );
}
