import React, { lazy, Suspense, useMemo } from "react";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { pdfColumns } from "../bonusReportFields";
import { employeeName, sectorName } from "../bonusReportFields";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// Bonus report-এর mode-specific columns, details ও summary-সহ PDF দেখায়।
export default function BonusReportPrint({ model, summary }) {
  // TablePdfViewer updates its own preparation state; keep the column array
  // stable so that each local update does not restart PDF generation.
  const columns = useMemo(() => pdfColumns(summary), [summary]);

  return (
    <Renderer permissions={[permissions.bonus.print]}>
      <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
        <Viewer
          title={summary ? "Bonus Summary Report" : "Employee Bonus Report"}
          filename={summary ? "bonus-summaries.pdf" : "employee-bonuses.pdf"}
          data={model.filtered}
          columns={columns}
          getRowLabel={summary ? sectorName : employeeName}
          summarySections={model.sections}
        />
      </Suspense>
    </Renderer>
  );
}
