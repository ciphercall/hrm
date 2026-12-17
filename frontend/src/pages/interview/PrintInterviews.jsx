import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import InterviewService from "@/services/InterviewService";
import TablePdfViewer from "@/components/ui/TablePdfViewer";
import { candidateName, detailFields, pdfColumns } from "./interviewFields";
export default function PrintInterviews() {
  const [params] = useSearchParams(),
    [result, setResult] = useState({
      mergedData: [],
      total: 0,
    }),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new InterviewService()
      .getAll(
        params.get("interviewId") || "",
        params.get("candidate") || "",
        params.get("designation") || "",
        params.get("filterStatus") || params.get("status") || "",
        params.get("start") || "",
        params.get("end") || "",
        1,
        1000,
        {
          signal: controller.signal,
        }
      )
      .then((data) => {
        if (!controller.signal.aborted) setResult(data);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Unable to load the interview report.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [params, retry]);
  return (
    <div>
      <Link className="employee-button" to="/interview">
        Back
      </Link>
      {error ? (
        <p role="alert">
          {error}
          <button onClick={() => setRetry((current) => current + 1)}>
            Retry
          </button>
        </p>
      ) : loading ? (
        <p role="status">Preparing interview report…</p>
      ) : (
        <TablePdfViewer
          title="Interview Report"
          filename="interview-report.pdf"
          columns={pdfColumns}
          data={result.mergedData || []}
          totalRows={result.total}
          detailFields={detailFields}
          maxDetailColumns={detailFields.length}
          getRowLabel={candidateName}
        />
      )}
    </div>
  );
}
