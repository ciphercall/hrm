import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import EmployeeService from "@/services/EmployeeService";
import TablePdfViewer from "@/components/ui/TablePdfViewer";
import { pdfColumns, detailFields, employeeName } from "./employeeFields";
import "./css/Employees.css";
export default function PrintEmployees() {
  const [params] = useSearchParams();
  const [rows, setRows] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  // URL-এর print filters দিয়ে report data আনে এবং retry-তে request আবার চালায়।
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new EmployeeService()
      .getAll(
        ...[
          "filterEmployeeId",
          "filterEmployeeFirstName",
          "filterPhoneNumber",
          "filterEmail",
          "filterBloodGroup",
          "filterStatus",
          "start",
          "end",
        ].map((key) => params.get(key) || "")
      )
      .then((data) => {
        if (active) setRows(data || []);
      })
      .catch(() => {
        if (active)
          setError("Unable to load the employee report. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params, retry]);
  return (
    <div>
      <Link className="employee-button" to="/employees">
        Back to employees
      </Link>
      {loading ? (
        <p role="status">Loading employee report…</p>
      ) : error ? (
        <p role="alert">
          {error}
          <button onClick={() => setRetry((value) => value + 1)}>Retry</button>
        </p>
      ) : (
        <TablePdfViewer
          title="Employee Report"
          filename="employee-report.pdf"
          columns={pdfColumns}
          data={rows}
          detailFields={detailFields}
          maxDetailColumns={detailFields.length}
          getRowLabel={employeeName}
        />
      )}
    </div>
  );
}
