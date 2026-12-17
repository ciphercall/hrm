import React, { lazy, Suspense } from "react";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { pdfColumns } from "../stockFields";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// Print scope selector ও index table-এর columns PDF report-এ দেখায়।
export default function StockPrintView({ model, sections }) {
  const rows =
    model.print && model.scope === "all" ? model.printRows : model.report.rows;
  return (
    <Renderer permissions={[permissions.newLeaveStock.print]}>
      <div className="stock-print-options">
        <label htmlFor="stock-print-scope">Print scope</label>
        <SearchableNativeSelect
          id="stock-print-scope"
          value={model.scope}
          onChange={(event) => model.setScope(event.target.value)}
        >
          <option value="all">All filtered stocks</option>
          <option value="page">Current page</option>
        </SearchableNativeSelect>
      </div>
      {model.printLoading ? (
        <p role="status">Preparing all filtered stock records…</p>
      ) : model.printError ? (
        <div className="employee-error" role="alert">
          {model.printError}
          <button onClick={model.retryPrint}>Retry print</button>
        </div>
      ) : (
        <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
          <Viewer
            title="Leave Stock Report"
            filename="leave-stock.pdf"
            columns={pdfColumns}
            data={rows}
            summarySections={sections}
          />
        </Suspense>
      )}
    </Renderer>
  );
}
