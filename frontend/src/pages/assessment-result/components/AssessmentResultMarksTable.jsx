import React from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import { value } from "../../bazar/bazarFields";

// Assessment result-এর saved employee marks-কে sortable table-এ দেখায়।
export default function AssessmentResultMarksTable({ rows, keys }) {
  const columns = keys.map((key) => ({
    name: key,
    total:
      key !== "Employee" && key !== "employeeId" && key !== "id"
        ? (row) => row[key]
        : undefined,
    ...(key === "Employee" ? { width: "30%" } : {}),
    selector: (row) => value(row[key]),
    sortable: true,
    cell: (row) =>
      key === "Employee" ? (
        <span className="result-employee-name">{value(row[key])}</span>
      ) : (
        value(row[key])
      ),
  }));

  return (
    <GlobalTable
      showColumnTotals
      title="Employee assessment marks"
      data={rows.map((row, index) => ({ ...row, id: index }))}
      columns={columns}
      summary={
        <span>
          <strong>{rows.length}</strong> Employees
        </span>
      }
    />
  );
}
