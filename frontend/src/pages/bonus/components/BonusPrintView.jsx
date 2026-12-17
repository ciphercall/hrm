import React, { lazy, Suspense } from "react";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { pdfColumns, total, money } from "../bonusApplyFields";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// Current bonus preview, scope ও total summary PDF viewer-এ পাঠায়।
export default function BonusPrintView({ model }) {
  const sector =
    model.sectors.find((option) => option.value === model.form.sectorId)
      ?.label || model.form.sectorId;
  const stage = model.calculated
    ? "Calculated bonus preview"
    : "Calculation required";
  return (
    <Renderer permissions={[permissions.bonus.print]}>
      <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
        <Viewer
          title={"Employee Bonus · " + (model.form.bonusName || "Preview")}
          filename="employee-bonus.pdf"
          columns={pdfColumns}
          data={model.rows}
          summarySections={[
            {
              title: "Bonus information",
              fields: [
                { label: "Sector", value: sector },
                { label: "Date", value: model.form.referenceDate },
                { label: "Total bonus", value: money(total(model.rows)) },
                { label: "Stage", value: stage },
              ],
            },
          ]}
        />
      </Suspense>
    </Renderer>
  );
}
