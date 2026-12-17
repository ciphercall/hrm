import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import EmployeeFacilityService from "@/services/EmployeeFacilityService";
import TablePdfViewer from "@/components/ui/TablePdfViewer";
import { employeeName, detailFields, pdfColumns } from "./facilityFields";
import "../employees/css/Employees.css";
export default function PrintEmployeeFacilities() {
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
    new EmployeeFacilityService()
      .getAll(
        params.get("filterSector") || "",
        params.get("filterEmployee") || "",
        params.get("filterStatus") || "",
        params.get("start") || "",
        params.get("end") || "",
        1,
        3000,
        false,
        {
          signal: controller.signal,
        }
      )
      .then((data) => {
        if (!controller.signal.aborted) setResult(data);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Unable to load facility report.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [params, retry]);
  return (
    <div>
      <Link className="employee-button" to="/employee-facility">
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
        <p role="status">Preparing facility report…</p>
      ) : (
        <TablePdfViewer
          title="Employee Facility Report"
          filename="employee-facilities.pdf"
          columns={pdfColumns}
          data={(result.mergedData || []).map((row, index) => ({
            ...row,
            serialNumber: index + 1,
          }))}
          totalRows={result.total}
          detailFields={detailFields}
          maxDetailColumns={detailFields.length}
          getRowLabel={employeeName}
        />
      )}
    </div>
  );
}
