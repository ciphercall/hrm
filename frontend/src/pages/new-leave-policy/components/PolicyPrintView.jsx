import React, { lazy, Suspense } from "react";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { pdfColumns } from "../policyFields";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// Expanded policy table columns এবং applied filter summary print-এ দেখায়।
export default function PolicyPrintView({ rows, summarySections }) {
  return (
    <Renderer permissions={[permissions.newLeavePolicy.print]}>
      <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
        <Viewer
          title="Leave Policy Report"
          filename="leave-policies.pdf"
          columns={pdfColumns}
          data={rows}
          summarySections={summarySections}
        />
      </Suspense>
    </Renderer>
  );
}
