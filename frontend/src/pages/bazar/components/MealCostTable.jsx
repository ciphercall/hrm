import React from "react";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import { sum } from "../mealCostFields";
import { money } from "../bazarFields";

// Sector bazar/meal counts, nested details, and period totals render করে।
export default function MealCostTable({ rows, columns, caption }) {
  return (
    <GlobalTable
      showColumnTotals
      key={caption}
      title="Meal Cost Overview"
      description={caption}
      data={rows.map((row) => ({ ...row, id: row._reportId }))}
      columns={columns}
      summary={
        <>
          <span>
            <strong>{rows.length}</strong> Sectors
          </span>
          <span>
            <strong>{money(sum(rows, "bazarCostTotal"))}</strong> Bazar cost
          </span>
          <span>
            <strong>{money(sum(rows, "employeeMealCount"))}</strong> Employee
            meals
          </span>
          <span>
            <strong>{money(sum(rows, "netMealCost"))}</strong> Net meal cost
          </span>
        </>
      }
    />
  );
}
