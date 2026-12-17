import React from "react";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { Pdf } from "../../bazar/BazarCommon";
import { pdfColumns } from "../mealFields";

// Meal records ও applied search filters-সহ shared PDF view render করে।
export default function MealPrintView({ model, filters }) {
  return (
    <Renderer permissions={[permissions.meal.print]}>
      <Pdf
        title="Meal Report"
        filename="meals-report.pdf"
        data={model.report.data}
        totalRows={model.report.total}
        columns={pdfColumns}
        summarySections={[
          {
            title: "Applied filters",
            fields: [
              { label: "Scope", value: "Displayed records" },
              ...filters
                .filter((field) => model.query[field.key])
                .map((field) => ({
                  label: field.label,
                  value:
                    field.options?.find(
                      (option) =>
                        String(option.value) === String(model.query[field.key])
                    )?.label || model.query[field.key],
                })),
            ],
          },
        ]}
      />
    </Renderer>
  );
}
