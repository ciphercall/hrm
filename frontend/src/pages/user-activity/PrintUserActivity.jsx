import React, { Suspense, lazy, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import UserActivityService from "@/services/UserActivityService";
import { pdfColumns } from "./activityFields";
import "./UserActivity.css";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

export default function PrintUserActivity() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const userId = searchParams.get("userId") || "";
  const selectedUser = searchParams.get("userName") || "";
  const module = searchParams.get("filterModuleName") || "";

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new UserActivityService()
      .getAll(userId, selectedUser, module)
      .then((rows) => {
        if (active) setActivities(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (active)
          setError("Unable to load the user activity report. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId, selectedUser, module]);

  const filters = [
    ...(selectedUser ? [{ label: "User", value: selectedUser }] : []),
    ...(module ? [{ label: "Module", value: module }] : []),
  ];

  return (
    <main className="employee-list-page user-activity-print-page">
      {loading ? (
        <p role="status">Loading user activity report…</p>
      ) : error ? (
        <p role="alert" className="employee-error">
          {error}
        </p>
      ) : (
        <>
          <button
            type="button"
            className="employee-button"
            onClick={() => navigate("/user-activity")}
          >
            Close print viewer
          </button>
          <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
            <TablePdfViewer
              title="User Activity Report"
              filename="user-activity-report.pdf"
              columns={pdfColumns}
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
