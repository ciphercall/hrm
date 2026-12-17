import React, { lazy, Suspense } from "react";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { pdfColumns } from "../ledgerFields";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// Print scope selector ও index table-এর columns ledger PDF-এ দেখায়।
export default function LedgerPrintView({ model, sections }) {
  const rows =
    model.print && model.scope === "all" ? model.printRows : model.report.rows;
  return (
    <Renderer permissions={[permissions.newLeaveLedger.print]}>
      <div className="leave-ledger-print-options">
        <label htmlFor="leave-ledger-print-scope">Print scope</label>
        <SearchableNativeSelect
          id="leave-ledger-print-scope"
          value={model.scope}
          onChange={(event) => model.setScope(event.target.value)}
        >
          <option value="all">All filtered ledgers</option>
          <option value="page">Current page</option>
        </SearchableNativeSelect>
      </div>
      {model.printLoading ? (
        <p role="status">Preparing all filtered ledger records…</p>
      ) : model.printError ? (
        <div className="employee-error" role="alert">
          {model.printError}
          <button onClick={model.retryPrint}>Retry print</button>
        </div>
      ) : (
        <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
          <Viewer
            title="Leave Ledger Report"
            filename="leave-ledger.pdf"
            columns={pdfColumns}
            data={rows}
            summarySections={sections}
          />
        </Suspense>
      )}
    </Renderer>
  );
}
