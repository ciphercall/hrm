import React from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import BazarDepositService from "@/services/BazarDepositService";
import { StatusCell } from "../../bazar/BazarCommon";
import {
  money,
  numeric,
  person,
  sectorName,
  dateLabel,
  value,
} from "../../bazar/bazarFields";
import { departmentName, monthlyTotal } from "../depositFields";
import BazarDepositActions from "./BazarDepositActions";

// Deposit details appear in the row so the table needs no expandable section.
export default function BazarDepositTable({ model, onEdit }) {
  const rows = model.report.data;
  const columns = [
    {
      name: "Deposit / Date",
      width: "11%",
      sortable: true,
      selector: (row) => row.depDate,
      cell: (row) => (
        <div>
          <strong>{row.bazarDepositId || row.id}</strong>
          <p>{dateLabel(row.depDate)}</p>
        </div>
      ),
    },
    {
      name: "Sector",
      width: "9%",
      sortable: true,
      selector: sectorName,
      cell: (row) => <strong>{sectorName(row)}</strong>,
    },
    {
      name: "Department",
      width: "9%",
      sortable: true,
      selector: departmentName,
      cell: (row) => departmentName(row),
    },
    {
      name: "Type",
      width: "7%",
      sortable: true,
      selector: (row) => row.depType,
    },
    {
      total: true,
      name: "Amount",
      width: "8%",
      sortable: true,
      selector: (row) => numeric(row.dAmount),
      cell: (row) => (
        <strong
          className={
            numeric(row.dAmount) < 0 ? "deposit-withdraw" : "deposit-credit"
          }
        >
          {money(row.dAmount)}
        </strong>
      ),
    },
    {
      name: "Cumulative amount",
      width: "9%",
      sortable: true,
      selector: (row) => numeric(row.totalDAmount),
      cell: (row) => money(row.totalDAmount),
    },
    {
      name: "Approved monthly net",
      width: "11%",
      selector: (row) => monthlyTotal(rows, row),
      cell: (row) => money(monthlyTotal(rows, row)),
    },
    {
      name: "Note",
      width: "10%",
      selector: (row) => row.note || "",
      cell: (row) => (
        <span className="deposit-note-cell">{value(row.note)}</span>
      ),
    },
    {
      name: "Status / Approval",
      width: "18%",
      cell: (row) => (
        <div>
          <StatusCell
            kind="bazarDeposit"
            service={BazarDepositService}
            details={row}
            onSuccess={model.refresh}
          />
          <p>Created by {person(row.crBy)}</p>
          <p>Approved by {person(row.appBy)}</p>
        </div>
      ),
    },
    {
      name: "Actions",
      width: "8%",
      cell: (row) => (
        <BazarDepositActions
          row={row}
          refresh={model.refresh}
          onEdit={onEdit}
        />
      ),
    },
  ];
  return (
    <GlobalTable
      showColumnTotals
      key={JSON.stringify(model.query)}
      title="Bazar Deposit Overview"
      data={rows}
      columns={columns}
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
      getRowLabel={(row) => row.bazarDepositId || "Deposit #" + row.id}
      summary={
        <>
          <span>
            <strong>{rows.length}</strong> Records
          </span>
          <span>
            <strong>
              {money(
                rows.reduce(
                  (sum, row) => sum + Math.max(0, numeric(row.dAmount)),
                  0
                )
              )}
            </strong>{" "}
            Deposits
          </span>
          <span>
            <strong>
              {money(
                rows.reduce(
                  (sum, row) =>
                    sum + Math.abs(Math.min(0, numeric(row.dAmount))),
                  0
                )
              )}
            </strong>{" "}
            Withdrawals
          </span>
          <span>
            <strong>
              {money(rows.reduce((sum, row) => sum + numeric(row.dAmount), 0))}
            </strong>{" "}
            Net on this page
          </span>
        </>
      }
    />
  );
}
