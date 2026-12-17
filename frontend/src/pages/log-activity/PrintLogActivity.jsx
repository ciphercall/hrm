import React, { Suspense, lazy, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import LogActivityService from "@/services/LogActivityService";
import { logPdfColumns } from "./logActivityFields";
import "../circular/CircularIndex.css";
import "../employees/css/Employees.css";
import "./LogActivity.css";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

export default function PrintLogActivity() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const userId = searchParams.get("user") || searchParams.get("userId") || "";
  const selectedUser = searchParams.get("userName") || "";

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new LogActivityService()
      .getAll(userId, selectedUser)
      .then((rows) => {
        if (active) setActivities(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (active)
          setError("Unable to load the log activity report. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId, selectedUser]);

  const filters = selectedUser ? [{ label: "User", value: selectedUser }] : [];
  return (
    <main className="circular-workspace employee-workspace log-activity-page">
      {loading ? (
        <p role="status">Loading log activity report…</p>
      ) : error ? (
        <p role="alert" className="employee-error">
          {error}
        </p>
      ) : (
        <>
          <button
            type="button"
            className="global-filters-link global-filters-print"
            onClick={() => navigate("/log-activity")}
          >
            Close print viewer
          </button>
          <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
            <TablePdfViewer
              title="Log Activity Report"
              filename="log-activity-report.pdf"
              columns={logPdfColumns}
              data={activities}
              totalRows={activities.length}
              summarySections={
                filters.length
                  ? [{ title: "Applied filters", fields: filters }]
                  : []
              }
            />
          </Suspense>
        </>
      )}
    </main>
  );
}
