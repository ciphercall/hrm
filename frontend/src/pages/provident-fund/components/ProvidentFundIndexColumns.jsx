import React from "react";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import ProvidentFundActionMenu from "@/components/encaps/providentfunds/ProvidentFundActionMenu";
import UpdateProvidentFundStatus from "@/components/encaps/providentfunds/UpdateProvidentFundStatus";
import {
  employeeName,
  monthLabel,
  money,
  value,
  dateLabel,
} from "../providentFundFields";

// List table-এর 상세 row-এ contribution ও approval তথ্য দেখায়.
export function ProvidentFundExpanded({ data, detailFields }) {
  return (
    <div className="providentFund-expanded">
      {detailFields.map((field) => (
        <div key={field.key}>
          <strong>{field.label}</strong>
          <p>{field.value(data)}</p>
        </div>
      ))}
    </div>
  );
}

// Index-এর sortable columns, status permission ও action menu তৈরি করে.
export default function useProvidentFundColumns(refresh) {
  return [
    {
      name: "Employee & Month",
      minWidth: "260px",
      sortable: true,
      selector: employeeName,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{employeeName(row)}</strong>
          <small>
            {value(row.employee?.emp_id)} · {monthLabel(row.month)}
          </small>
        </div>
      ),
    },
    {
      total: { Balance: "openingBalance", Interest: "openingBalanceInterest" },
      name: "Opening balance",
      minWidth: "190px",
      sortable: true,
      selector: (row) => Number(row.openingBalance),
      cell: (row) => (
        <div className="employee-cell">
          <strong>{money(row.openingBalance)}</strong>
          <small>Interest {money(row.openingBalanceInterest)}</small>
        </div>
      ),
    },
    {
      total: {
        Contribution: "monthlyPfAmount",
        Interest: (row) => row.monthlyPfInetrest ?? row.monthlyPfInterest,
      },
      name: "Monthly contribution",
      minWidth: "200px",
      sortable: true,
      selector: (row) => Number(row.monthlyPfAmount),
      cell: (row) => (
        <div className="employee-cell">
          <strong>{money(row.monthlyPfAmount)}</strong>
          <small>
            Interest {money(row.monthlyPfInetrest ?? row.monthlyPfInterest)}
          </small>
        </div>
      ),
    },
    {
      total: {
        Total: "closingBalanceWithProfit",
        Balance: "closingBalance",
        Profit: "closingBalanceProfit",
      },
      name: "Closing balance",
      minWidth: "210px",
      sortable: true,
      selector: (row) => Number(row.closingBalanceWithProfit),
      cell: (row) => (
        <div className="employee-cell">
          <strong>{money(row.closingBalanceWithProfit)}</strong>
          <small>
            Balance {money(row.closingBalance)} · Profit{" "}
            {money(row.closingBalanceProfit)}
          </small>
        </div>
      ),
    },
    {
      name: "Schedule",
      minWidth: "200px",
      sortable: true,
      selector: (row) => row.addDate,
      cell: (row) => (
        <div className="employee-cell">
          <strong>Added {dateLabel(row.addDate)}</strong>
          <small>Withdrawn {dateLabel(row.wdrDate)}</small>
        </div>
      ),
    },
    {
      name: "Status",
      minWidth: "170px",
      cell: (row) => (
        <div
          className="global-table-status"
          data-status={String(row.status).toLowerCase()}
        >
          <Renderer
            permissions={[permissions.providentFund.approved]}
            status={row.status}
          >
            <UpdateProvidentFundStatus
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
      cell: (row) => <ProvidentFundActionMenu row={row} onSuccess={refresh} />,
    },
  ];
}
