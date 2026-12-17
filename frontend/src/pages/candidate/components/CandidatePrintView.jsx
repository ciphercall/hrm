import React, { lazy, Suspense } from "react";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { candidateName, detailFields, pdfColumns } from "../candidateFields";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// Candidate report-কে existing PDF columns ও details দিয়ে render করে।
export default function CandidatePrintView({ model }) {
  return (
    <Renderer permissions={[permissions.candidate.print]}>
      <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
        <Viewer
          title="Candidate Report"
          filename="candidates.pdf"
          columns={pdfColumns}
          data={model.rows}
          totalRows={model.total}
          detailFields={detailFields}
          maxDetailColumns={6}
          getRowLabel={candidateName}
        />
      </Suspense>
    </Renderer>
  );
}
