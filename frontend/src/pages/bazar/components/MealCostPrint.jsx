import React from "react";
import { Pdf } from "../BazarCommon";
import { pdfColumns } from "../mealCostFields";

// Month/year period-এ generated meal-cost data PDF report-এ render করে।
export default function MealCostPrint({ rows, caption, period }) {
  return (
    <Pdf
      title={"Meal Cost Report · " + caption}
      filename={"meal-cost-report-" + period + ".pdf"}
      data={rows}
      totalRows={rows.length}
      columns={pdfColumns}
      summarySections={[
        {
          title: "Applied filters",
          fields: [{ label: "Period", value: caption }],
        },
      ]}
    />
  );
}
