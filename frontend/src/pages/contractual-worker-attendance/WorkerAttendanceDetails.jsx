import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import WorkerAttendanceService from "@/services/WorkerAttendanceService";
import usePrintView from "@/hooks/usePrintView";
import "@/pages/employees/css/Employees.css";
import "@/pages/contract-workers/Contractual.css";
import "./WorkerAttendanceDetails.css";
import WorkerAttendanceRecordView from "./WorkerAttendanceRecordView";

export default function WorkerAttendanceDetails() {
  const { id } = useParams();
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: record
      ? `Worker attendance · ${record.id}`
      : "Worker attendance details",
    printStyles:
      ".employee-detail-section { break-inside: avoid; border: 1px solid #bbb; background: white; color: black; } .employee-detail-section h2 { color: #111; border-bottom: 1px solid #ddd; } .employee-detail-section dt { color: #555; } .employee-detail-section dd { color: #111; } .worker-attendance-summary dl { grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px 12px; } .worker-attendance-detail-scroll { overflow: visible; } .worker-attendance-detail-scroll table { min-width: 0; width: 100%; table-layout: fixed; border-collapse: collapse; } .worker-attendance-detail-scroll th, .worker-attendance-detail-scroll td { padding: 4px; font-size: 8px; color: #111; border: 1px solid #bbb; background: white; } .worker-attendance-detail-scroll th { font-weight: 700; } .worker-attendance-detail-scroll td { overflow-wrap: anywhere; } .worker-attendance-rows h2 { color: #111; } .shared-print-letterhead { margin-bottom: 6pt; padding-bottom: 6pt; } .shared-print-signatures { margin-top: 20pt; padding: 0 6pt; } @page { size: A4 portrait; margin: 8mm; }",
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new WorkerAttendanceService()
      .getOne(id)
      .then((data) => {
        if (!data) throw new Error("Attendance record not found");
        if (active) setRecord(data);
      })
      .catch(() => {
        if (active)
          setError("Unable to load attendance details. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, retry]);

  return (
    <div className="employee-details-page contractual-page worker-attendance-details-page">
      <header className="employee-page-heading">
        <div>
          <span className="employee-eyebrow">WORKER ATTENDANCE</span>
          <h1>Attendance details</h1>
          <p>Attendance totals and employee-by-employee meal records.</p>
        </div>
        <div className="employee-heading-actions">
          <Link
            className="employee-button back-arrow-button"
            to="/worker-attendances"
          >
            <Icon icon="heroicons:arrow-left" /> Back
          </Link>
          {record && (
            <Renderer permissions={[permissions.workerAttendance.update]}>
              <Link
                className="employee-button primary"
                to={`/worker-attendance-update/${id}`}
              >
                <Icon icon="heroicons:pencil-square" /> Edit
              </Link>
            </Renderer>
          )}
          {record && (
            <Renderer permissions={[permissions.workerAttendance.print]}>
              <button
                className="employee-button"
                type="button"
                onClick={printView}
                disabled={!record || loading}
              >
                <Icon icon="heroicons:printer" /> Print
              </button>
            </Renderer>
          )}
        </div>
      </header>

      {loading ? (
        <div className="employee-form-skeleton" role="status">
          Loading attendance…
          {Array.from({ length: 4 }, (_, i) => (
            <span key={i} />
          ))}
        </div>
      ) : error ? (
        <div role="alert" className="employee-error">
          {error}
          <button type="button" onClick={() => setRetry((n) => n + 1)}>
            Retry
          </button>
        </div>
      ) : (
        record && (
          <div ref={printRef}>
            <WorkerAttendanceRecordView record={record} />
          </div>
        )
      )}
      {printFrame}
    </div>
  );
}
