import React, { useMemo } from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import { dateLabel, money, total } from "../bonusApplyFields";

// Eligible employees-এর salary ও bonus দেখায়; calculation শেষে amount editable।
export default function BonusEmployeeTable({ model }) {
  const rows = useMemo(
    () => model.rows.map((row, index) => ({ ...row, serial: index + 1 })),
    [model.rows]
  );
  const columns = [
    {
      name: "SN",
      width: "65px",
      selector: (row) => row.serial,
    },
    {
      name: "Employee",
      sortable: true,
      selector: (row) => row.employeeName,
      cell: (row) => (
        <div>
          <strong>{row.employeeName || "Employee"}</strong>
        </div>
      ),
    },
    { name: "Joined", selector: (row) => dateLabel(row.fDate) },
    {
      total: { "": "sGross" },
      name: "Gross salary",
      selector: (row) => money(row.sGross),
    },
    {
      total: { "": "basics" },
      name: "Basic salary",
      selector: (row) => money(row.basics),
    },
    {
      total: { "": "calculatedBonus" },
      name: "Bonus amount",
      cell: (row) =>
        model.calculated ? (
          <input
            placeholder={"Bonus amount for " + row.employeeName}
            className="bonus-row-amount"
            type="number"
            min="0"
            step=".01"
            aria-label={"Bonus amount for " + row.employeeName}
            value={row.calculatedBonus}
            disabled={model.saving}
            onChange={(event) => {
              model.setRows((current) =>
                current.map((employee) =>
                  employee.employeeId === row.employeeId
                    ? { ...employee, calculatedBonus: event.target.value }
                    : employee
                )
              );
              model.setPrint(false);
            }}
          />
        ) : (
          <strong>{money(row.calculatedBonus)}</strong>
        ),
    },
  ];
  return (
    <div className="bonus-eligible-table">
      <GlobalTable
        showColumnTotals
        title="Eligible Employee Bonuses"
        columns={columns}
        data={rows}
        loading={model.loading}
        pagination={false}
        summary={
          <>
            <span>
              <strong>{model.rows.length}</strong> Employees
            </span>
            <span>
              <strong>{money(total(model.rows))}</strong> Total bonus
            </span>
          </>
        }
      />
    </div>
  );
}
