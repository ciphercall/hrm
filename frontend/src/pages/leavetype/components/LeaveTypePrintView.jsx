import React, { lazy, Suspense } from "react";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { pdfColumns } from "../leaveTypeFields";

const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));

// Filter করা leave type records-কে existing PDF viewer-এ পাঠায়।
export default function LeaveTypePrintView({ rows }) {
  return (
    <Renderer permissions={[permissions.leaveType.print]}>
      <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
        <Viewer
          title="Leave Type Report"
          filename="leave-types.pdf"
          data={rows}
          columns={pdfColumns}
        />
      </Suspense>
    </Renderer>
  );
}
