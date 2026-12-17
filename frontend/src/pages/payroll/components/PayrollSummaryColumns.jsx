import React from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import TableActionMenu from "@/components/ui/TableActionMenu";
import permissions from "@/constant/permissions";
import {
  summaryLabel,
  money,
  value,
  monthLabel,
} from "../payrollSummaryFields";
import { sectorLabelOf } from "../../../utils/sectorDisplay.js";

// Payroll summary row থেকে employee payroll list/edit link বানায়।
function Actions({ row }) {
  const { user } = useSelector((state) => state.auth);
  const authorization = new AuthorizationService(user || null);
  const can = (permission) =>
    authorization.canRender([permission], user?.permissions || []);
  const params = new URLSearchParams({
    month: row.month || "",
    sectorId: String(row.sectorId ?? ""),
  });
  const items = [
    {
      label: "View",
      icon: "heroicons:eye",
      to: `/payrolls-list?${params}`,
      permission: permissions.payroll.read,
    },
    {
      label: "Edit",
      icon: "heroicons:pencil-square",
      to: `/edit-payrolls?${params}`,
      permission: permissions.payroll.update,
    },
  ].filter((item) => can(item.permission));
  return (
    <TableActionMenu label={`Actions for ${summaryLabel(row)}`} items={items} />
  );
}

// Group table-এ sector, deductions, salary totals ও row actions দেখায়।
export default function usePayrollSummaryColumns() {
  return [
    {
      name: "Sector & Month",
      width: "16%",
      sortable: true,
      selector: summaryLabel,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(sectorLabelOf(row))}</strong>
          <small>{monthLabel(row.month)}</small>
        </div>
      ),
    },
    {
      total: { Gross: "total_sGross", Absence: "total_absenceDeduction" },
      name: "Gross & Absence",
      width: "14%",
      sortable: true,
      selector: (row) => Number(row.total_sGross),
      cell: (row) => (
        <div className="employee-cell">
          <strong>{money(row.total_sGross)}</strong>
          <small>Absence {money(row.total_absenceDeduction)}</small>
        </div>
      ),
    },
    {
      total: {
        PF: "total_providentFund",
        Loan: "total_loan",
        Tax: "total_tax",
      },
      name: "Fund, Loan & Tax",
      width: "15%",
      cell: (row) => (
        <div className="employee-cell">
          <strong>PF {money(row.total_providentFund)}</strong>
          <small>
            Loan {money(row.total_loan)} · Tax {money(row.total_tax)}
          </small>
        </div>
      ),
    },
    {
      total: {
        Service: "total_serviceBill",
        Punishment: "total_punishment",
        Meals: "total_mess",
        Deposit: "total_messDeposit",
        Other: "total_others",
      },
      name: "Other deductions",
      width: "26%",
      cell: (row) => (
        <div className="employee-cell">
          <strong>
            Service {money(row.total_serviceBill)} · Punishment{" "}
            {money(row.total_punishment)}
          </strong>
          <small>
            Meal {money(row.total_mess)} · Deposit{" "}
            {money(row.total_messDeposit)} · Other {money(row.total_others)}
          </small>
        </div>
      ),
    },
    {
      total: { Receivable: "total_netReceivable", Pay: "total_netPay" },
      name: "Payment totals",
      width: "22%",
      sortable: true,
      selector: (row) => Number(row.total_netReceivable),
      cell: (row) => (
        <div className="employee-cell">
          <strong>Receivable {money(row.total_netReceivable)}</strong>
          <small>Net pay {money(row.total_netPay)}</small>
        </div>
      ),
    },
    { name: "Actions", width: "7%", cell: (row) => <Actions row={row} /> },
  ];
}
