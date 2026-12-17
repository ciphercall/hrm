import React from "react";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { Pdf } from "../../bazar/BazarCommon";
import { pdfColumns, monthlyTotal } from "../depositFields";

// Mess deposit rows ও applied filter scope PDF report-এ দেখায়।
export default function MessDepositPrint({ model, fields }) {
  const rows = model.report.data.map((row) => ({
    ...row,
    _monthlyApprovedNet: monthlyTotal(model.report.data, row),
  }));
  return (
    <Renderer permissions={[permissions.messDeposit.print]}>
      <Pdf
        title="Mess Deposit Report"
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
