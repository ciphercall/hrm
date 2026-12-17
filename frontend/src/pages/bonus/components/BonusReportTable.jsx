import React from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import BonusReportActions, { BonusGroupStatus } from "../BonusReportActions";
import {
  amountTotal,
  employeeName,
  sectorName,
  text,
} from "../bonusReportFields";
import { money, dateLabel } from "../bonusApplyFields";

// Summary বা employee report অনুযায়ী columns, actions, and totals তৈরি করে।
export default function BonusReportTable({ model, summary, refresh, reduced }) {
  const filtered = model.filtered;
  const tableData = summary
    ? filtered.map((row, index) => ({ ...row, _serial: index + 1 }))
    : filtered;
  const columns = [
    ...(summary
      ? [
          {
            name: "SN",
            width: "5%",
            minWidth: "56px",
            selector: (row) => row._serial,
          },
        ]
      : []),
    {
      name: summary ? "Sector" : "Employee / Sector",
      width: summary ? "20%" : "15%",
      sortable: true,
      selector: summary ? sectorName : employeeName,
      cell: (row) => (
        <div>
          <strong>{summary ? sectorName(row) : employeeName(row)}</strong>
          {!summary && (
            <p>{text(row.employee?.emp_id) + " · " + sectorName(row)}</p>
          )}
        </div>
      ),
    },
    {
      name: "Bonus information",
      width: summary ? "21%" : "13%",
      sortable: true,
      selector: (row) => row.bonus_name,
      cell: (row) => (
        <div>
          <strong>{text(row.bonus_name)}</strong>
          <p>
            {text(row.bonus_category)} · {text(row.bonus_type)}
          </p>
        </div>
      ),
    },
    {
      name: "Bonus date",
      width: summary ? "12%" : "8%",
      sortable: true,
      selector: (row) => row.bonus_date,
      cell: (row) => dateLabel(row.bonus_date),
    },
    ...(!summary
      ? [
          {
            total: { Gross: "gross_salary", Basic: "basic_salary" },
            name: "Salary",
            width: "10%",
            cell: (row) => (
              <div>
                Gross {money(row.gross_salary)}
                <p>Basic {money(row.basic_salary)}</p>
              </div>
            ),
          },
          {
            name: "Payment / employee status",
            width: "14%",
            cell: (row) => (
              <div>
                <small>Payment: {text(row.employeeFacility?.paymentMethod)}</small>
                <p>Employee: {text(row.employee?.emp_status)}</p>
              </div>
            ),
          },
          {
            name: "Created / approved by",
            width: "14%",
            cell: (row) => (
              <div>
                <small>Created: {text(row.crby)}</small>
                <p>Approved: {text(row.appby)}</p>
              </div>
            ),
          },
        ]
      : []),
    {
      total: true,
      name: summary ? "Total bonus" : "Bonus amount",
      width: summary ? "14%" : "10%",
      sortable: true,
      selector: (row) => (summary ? row.total_amount : row.amount),
      cell: (row) => (
        <strong className="bonus-report-amount">
          {money(summary ? row.total_amount : row.amount)}
        </strong>
      ),
    },
    {
      name: "Status",
      width: summary ? "14%" : "8%",
      cell: (row) =>
        summary ? (
          <Renderer
            permissions={[permissions.bonus.approved]}
            status={row.status}
          >
            <BonusGroupStatus row={row} onSuccess={refresh} />
          </Renderer>
        ) : (
          <span
            className="bonus-report-status"
            data-status={String(row.status).toLowerCase()}
          >
            {text(row.status)}
          </span>
        ),
    },
    {
      name: "Actions",
      width: summary ? "14%" : "8%",
      cell: (row) => (
        <BonusReportActions
          row={row}
          summary={summary}
          onSuccess={refresh}
          onView={() => {
            model.setSelected(row);
            window.scrollTo({
              top: 0,
              behavior: reduced ? "instant" : "smooth",
            });
          }}
        />
      ),
    },
  ];
  return (
    <div className={summary ? "bonus-summary-table" : "bonus-employee-table"}>
    <GlobalTable
      showColumnTotals
      key={
        summary ? JSON.stringify(model.query) : JSON.stringify(model.applied)
      }
      title={summary ? "Bonus Summary Overview" : "Employee Bonus Overview"}
      columns={columns}
      data={tableData}
      loading={model.loading}
      pagination={!summary}
      getRowLabel={summary ? sectorName : employeeName}
      summary={
        <>
          <span>
            <strong>{filtered.length}</strong> {summary ? "Groups" : "Bonuses"}
          </span>
          <span>
            <strong>{money(amountTotal(filtered, summary))}</strong> Total bonus
          </span>
          <span>
            <strong>
              {
                filtered.filter(
                  (row) => String(row.status).toLowerCase() === "approved"
                ).length
              }
            </strong>{" "}
            Approved
          </span>
        </>
      }
    />
    </div>
  );
}
