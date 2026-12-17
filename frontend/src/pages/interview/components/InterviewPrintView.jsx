import React, { lazy, Suspense } from "react";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { candidateName, detailFields, pdfColumns } from "../interviewFields";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// Interview print report existing PDF columns, details, and row count ব্যবহার করে।
export default function InterviewPrintView({ model }) {
  return (
    <Renderer permissions={[permissions.interview.print]}>
      <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
        <Viewer
          title="Interview Report"
          filename="interview-report.pdf"
          columns={pdfColumns}
          data={model.rows}
          totalRows={model.total}
          detailFields={detailFields}
          maxDetailColumns={detailFields.length}
          getRowLabel={candidateName}
        />
      </Suspense>
    </Renderer>
  );
}
