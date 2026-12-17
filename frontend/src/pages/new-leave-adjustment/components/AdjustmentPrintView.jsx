import React, { lazy, Suspense } from "react";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { pdfColumns } from "../adjustmentFields";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// Print scope ও index table-এর adjustment details PDF-এ render করে।
export default function AdjustmentPrintView({ model, sections }) {
  const rows =
    model.print && model.scope === "all" ? model.printRows : model.report.rows;
  return (
    <Renderer permissions={[permissions.newLeaveAdjustment.print]}>
      <div className="leave-adjustment-print-options">
        <label htmlFor="leave-adjustment-print-scope">Print scope</label>
        <SearchableNativeSelect
          id="leave-adjustment-print-scope"
          value={model.scope}
          onChange={(event) => model.setScope(event.target.value)}
        >
          <option value="all">All filtered adjustments</option>
          <option value="page">Current page</option>
        </SearchableNativeSelect>
      </div>
      {model.printLoading ? (
        <p role="status">Preparing all filtered adjustment records…</p>
      ) : model.printError ? (
        <div className="employee-error" role="alert">
          {model.printError}
          <button onClick={model.retryPrint}>Retry print</button>
        </div>
      ) : (
        <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
          <Viewer
            title="Leave Adjustment Report"
            filename="leave-adjustment.pdf"
            columns={pdfColumns}
            data={rows}
            summarySections={sections}
          />
        </Suspense>
      )}
    </Renderer>
  );
}
