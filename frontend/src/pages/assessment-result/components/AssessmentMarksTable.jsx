import React from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import { updateMark } from "../resultFields";
import { value } from "../../bazar/bazarFields";

// Employee mark grid দেখায়; review ধাপে একই cell read-only থাকে।
export default function AssessmentMarksTable({
  rows,
  keys,
  max,
  step,
  saving,
  onRowsChange,
}) {
  const columns = [
    {
      name: "Employee",
      width: "240px",
      cell: (row) => (
        <div>
          <strong>{value(row.Employee)}</strong>
          <p>Employee #{row.employeeId}</p>
        </div>
      ),
    },
    ...keys.map((key) => ({
      total: (row) => row[key],
      name: key,
      width: "100px",
      cell: (row) =>
        step === 2 ? (
          value(row[key])
        ) : (
          <input
            placeholder={getInputPlaceholder({
              label: `${key} marks for ${row.Employee}`,
              type: "number",
            })}
            aria-label={`${key} marks for ${row.Employee}`}
            type="number"
            min="0"
              max={max ?? undefined}
            step="any"
            disabled={saving}
            value={row[key] ?? ""}
            onChange={(event) => {
              const rawInput = event.target.value;
              const input =
                rawInput !== "" && max != null && Number(rawInput) > max
                  ? String(max)
                  : rawInput;
              onRowsChange((current) =>
                current.map((item, index) =>
                  index === row._index ? updateMark(item, key, input) : item
                )
              );
            }}
          />
        ),
    })),
    {
      name: "Total",
      total: { "": "Total" },
      width: "100px",
      cell: (row) => <strong>{value(row.Total)}</strong>,
    },
  ];

  return (
    <GlobalTable
      showColumnTotals
      title={step === 2 ? "Review employee marks" : "Employee marks"}
      columns={columns}
      data={rows.map((row, index) => ({ ...row, _index: index, id: index }))}
      summary={
        <span>
          <strong>{rows.length}</strong> Employees
        </span>
      }
    />
  );
}
