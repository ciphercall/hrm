import React from "react";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { Pdf } from "../../bazar/BazarCommon";
import { pdfColumns, monthlyTotal } from "../depositFields";

// Current deposit rows, monthly detail, and applied filter labels PDF-এ পাঠায়।
export default function BazarDepositPrint({ model, fields }) {
  const rows = model.report.data.map((row) => ({
    ...row,
    displayMonthlyNet: monthlyTotal(model.report.data, row),
  }));
  return (
    <Renderer permissions={[permissions.bazarDeposit.print]}>
      <Pdf
        title="Bazar Deposit Report"
        filename="bazar-deposits.pdf"
        data={rows}
        totalRows={model.report.total}
        columns={pdfColumns}
        summarySections={[
          {
            title: "Applied filters",
            fields: [
              {
                label: "Scope",
                value: model.report.server
                  ? "Displayed page"
                  : "Filtered records",
              },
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
