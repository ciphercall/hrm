import React from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import BazarService from "@/services/BazarService";
import { Actions, StatusCell } from "../BazarCommon";
import {
  monthlyApprovedTotal,
  money,
  numeric,
  pdfColumns,
  person,
  sectorName,
  dateLabel,
  value,
} from "../bazarFields";

// Bazar-এর সব report fields, actions, and totals main table-এ দেখায়।
export default function BazarOverviewTable({ model }) {
  const rows = model.report.data;
  const columns = [
    {
      name: "Bazar / Date",
      width: "12%",
      sortable: true,
      selector: (row) => row.bDate,
      cell: (row) => (
        <div>
          <strong>{value(row.bId || row.id)}</strong>
          <p>{dateLabel(row.bDate)}</p>
        </div>
      ),
    },
    { name: "Sector", width: "10%", sortable: true, selector: sectorName },
    {
      total: true,
      name: "Total amount",
      width: "9%",
      sortable: true,
      selector: (row) => numeric(row.totalAmount),
      cell: (row) => <strong>{money(row.totalAmount)}</strong>,
    },
    {
      total: { Discount: "discount", Other: "othersAmount" },
      name: "Adjustments",
      width: "11%",
      cell: (row) => (
        <div>
          <p>Discount {money(row.discount)}</p>
          <p>Other {money(row.othersAmount)}</p>
        </div>
      ),
    },
    {
      name: "Cumulative amount",
      width: "10%",
      selector: (row) => numeric(row.sumTotalAmount),
      cell: (row) => (
        <strong>
          {row.sumTotalAmount == null ? "—" : money(row.sumTotalAmount)}
        </strong>
      ),
    },
    {
      name: "Monthly approved total",
      width: "12%",
      selector: (row) => monthlyApprovedTotal(rows, row),
      cell: (row) => <strong>{money(monthlyApprovedTotal(rows, row))}</strong>,
    },
    {
      name: "Note",
      width: "9%",
      selector: (row) => value(row.note),
    },
    {
      name: "Status / Approval",
      width: "21%",
      cell: (row) => (
        <div>
          <StatusCell
            kind="bazar"
            service={BazarService}
            details={row}
            onSuccess={model.retry}
          />
          <p>By {person(row.crBy)}</p>
          <p>Approved by {person(row.appBy)}</p>
        </div>
      ),
    },
    {
      name: "Actions",
      width: "6%",
      cell: (row) => (
        <Actions
          row={row}
          kind="bazar"
          service={BazarService}
          view={"/bazar-details/" + row.id}
          edit={"/bazar-update/" + row.id}
          onSuccess={model.retry}
        />
      ),
    },
  ];
  return (
    <GlobalTable
      showColumnTotals
      key={JSON.stringify(model.query)}
      title="Bazar Overview"
      columns={columns}
      data={rows}
      loading={model.loading}
      {...(model.report.server
        ? {
            currentPage: model.page,
            rowsPerPage: model.report.perPage,
            totalRows: model.report.total,
            onPageChange: model.setPage,
            onRowsPerPageChange: (value) => {
              model.setLimit(value);
              model.setPage(1);
            },
            rowsPerPageOptions: [30, 50, 100],
          }
        : {})}
      summary={
        <>
          <span>
            <strong>{rows.length}</strong> On this page
          </span>
          <span>
            <strong>
              {money(
                rows.reduce((sum, row) => sum + numeric(row.totalAmount), 0)
              )}
            </strong>{" "}
            Total amount
          </span>
          <span>
            <strong>
              {
                rows.filter(
                  (row) => String(row.status).toLowerCase() === "approved"
                ).length
              }
            </strong>{" "}
            Approved
          </span>
        </>
      }
    />
  );
}
