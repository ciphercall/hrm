import React from "react";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import PayrollActionMenu from "@/components/encaps/payrolls/PayrollActionMenu";
import UpdatePayrollStatus from "@/components/encaps/payrolls/UpdatePayrollStatus";
import {
  employeeName,
  monthLabel,
  money,
  personName,
  value,
} from "../payrollFields";
import { sectorLabelOf } from "../../../utils/sectorDisplay.js";

// Payroll table columns, update permission ও row actions তৈরি করে।
export default function usePayrollColumns(refresh) {
  return [
    {
      name: "Employee & Month",
      width: "10%",
      sortable: true,
      selector: employeeName,
      cell: (row) => (
        <div className="employee-cell">
          <strong>{employeeName(row)}</strong>
          <small>
            ID {value(row.id)} · {value(row.employee?.emp_id)}
          </small>
          <small>{monthLabel(row.month)}</small>
        </div>
      ),
    },
    {
      name: "Sector & Payment",
      width: "8%",
      sortable: true,
      selector: (row) => sectorLabelOf(row),
      cell: (row) => (
        <div className="employee-cell">
          <strong>{value(sectorLabelOf(row))}</strong>
          <small>{value(row.paymentMethod)}</small>
        </div>
      ),
    },
    {
      total: { Gross: "sGross", Net: "netSalary" },
      name: "Salary",
      width: "9%",
      sortable: true,
      selector: (row) => Number(row.sGross),
      cell: (row) => (
        <div className="employee-cell">
          <strong>Gross {money(row.sGross)}</strong>
          <small>Net salary {money(row.netSalary)}</small>
        </div>
      ),
    },
    {
      total: {
        Basic: "basics",
        House: "houses",
        Medical: "medicals",
        Food: "foods",
      },
      name: "Earnings breakdown",
      width: "13%",
      cell: (row) => (
        <div className="employee-cell">
          <strong>Basic {money(row.basics)}</strong>
          <small>House {money(row.houses)}</small>
          <small>Medical {money(row.medicals)}</small>
          <small>Food {money(row.foods)}</small>
        </div>
      ),
    },
    {
      total: {
        Receivable: "netReceivable",
        Pay: "netPay",
        Adjustment: "adjustment",
      },
      name: "Payment summary",
      width: "14%",
      sortable: true,
      selector: (row) => Number(row.netReceivable),
      cell: (row) => (
        <div className="employee-cell">
          <strong>Receivable {money(row.netReceivable)}</strong>
          <small>
            Net pay {money(row.netPay)} · Adjustment {money(row.adjustment)}
          </small>
          <small>Other payable {money(row.othersPayable)}</small>
        </div>
      ),
    },
    {
      total: {
        PF: "providentFund",
        Loan: "loan",
        Tax: "tax",
        Absence: "absenceDeduction",
        Service: "serviceBill",
      },
      name: "Deductions",
      width: "14%",
      cell: (row) => (
        <div className="employee-cell">
          <strong>
            PF {money(row.providentFund)} · Loan {money(row.loan)} · Tax{" "}
            {money(row.tax)}
          </strong>
          <small>
            Absence {money(row.absenceDeduction)} · Service{" "}
            {money(row.serviceBill)}
          </small>
          <small>Absent days {value(row.absentDays)}</small>
        </div>
      ),
    },
    {
      total: {
        Punishment: "punishment",
        Meals: "mess",
        Deposit: "messDeposit",
        Other: "others",
      },
      name: "Other deductions",
      width: "13%",
      cell: (row) => (
        <div className="employee-cell">
          <strong>Punishment {money(row.punishment)}</strong>
          <small>Meal cost {money(row.mess)}</small>
          <small>Meal deposit {money(row.messDeposit)}</small>
          <small>Other {money(row.others)}</small>
          <small>Note {value(row.note)}</small>
        </div>
      ),
    },
    {
      name: "Status",
      width: "11%",
      cell: (row) => {
        const createdBy = personName(row.crBy);
        const approvedBy = personName(row.appBy);
        return (
          <div className="employee-cell">
            <div
              className="global-table-status"
              data-status={String(row.status).toLowerCase()}
            >
              <Renderer
                permissions={[permissions.payroll.approved]}
                status={row.status}
              >
                <UpdatePayrollStatus
                  details={row}
                  label={row.status}
                  onSuccess={refresh}
                />
              </Renderer>
            </div>
            {createdBy !== "—" && (
              <small>
                Created by <strong className="payroll-audit-name">{createdBy}</strong>
              </small>
            )}
            {approvedBy !== "—" && (
              <small>
                Approved by <strong className="payroll-audit-name">{approvedBy}</strong>
              </small>
            )}
          </div>
        );
      },
    },
    {
      name: "Actions",
      width: "7%",
      cell: (row) => <PayrollActionMenu row={row} onSuccess={refresh} />,
    },
  ];
}
