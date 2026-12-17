import React from "react";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { Pdf } from "../BazarCommon";
import { monthlyApprovedTotal, pdfColumns } from "../bazarFields";

// Current filtered bazar rows ও filter labels-সহ existing PDF report দেখায়।
export default function BazarPrintView({ model, fields }) {
  const rows = model.report.data.map((row) => ({
    ...row,
    displayMonthlyApprovedTotal: monthlyApprovedTotal(model.report.data, row),
  }));
  return (
    <Renderer permissions={[permissions.bazar.print]}>
      <Pdf
        title="Bazar Report"
        filename="bazar-report.pdf"
        data={rows}
        totalRows={model.report.total}
        columns={pdfColumns}
        summarySections={[
          {
            title: "Applied filters",
            fields: [
              { label: "Scope", value: "Displayed records" },
              ...fields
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
