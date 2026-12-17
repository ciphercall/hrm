import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import LetterHead from "@/components/encaps/print/LetterHead";
import WorkerAttendanceService from "@/services/WorkerAttendanceService";
import WorkerAttendanceRecordView from "./WorkerAttendanceRecordView";
import "@/pages/employees/css/Employees.css";
import "@/pages/contract-workers/Contractual.css";
import "./WorkerAttendanceDetails.css";

export default function PrintWorkerAttendanceDetails() {
  const { id } = useParams();
  const [record, setRecord] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    new WorkerAttendanceService()
      .getOne(id)
      .then((data) => {
        if (!data) throw new Error("Attendance record not found");
        if (active) setRecord(data);
      })
      .catch(() => {
        if (active) setError("Unable to load the attendance report.");
      });
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <main className="employee-details-page contractual-page worker-attendance-details-page worker-attendance-print-page">
      <div
        className="employee-heading-actions worker-attendance-print-actions"
        data-print-hidden
      >
        <Link
          className="employee-button back-arrow-button"
          to={`/worker-attendance-details/${id}`}
        >
          <Icon icon="heroicons:arrow-left" /> Back to attendance
        </Link>
        <button
          className="employee-button"
          type="button"
          onClick={() => window.print()}
          disabled={!record}
        >
          <Icon icon="heroicons:printer" /> Print
        </button>
      </div>
      {error ? (
        <p className="employee-error" role="alert">
          {error}
        </p>
      ) : record ? (
        <>
          <LetterHead />
          <header className="worker-attendance-print-title">
            <span>WORKER ATTENDANCE REPORT</span>
            <h1>Attendance #{record.id}</h1>
          </header>
          <WorkerAttendanceRecordView record={record} />
        </>
      ) : (
        <p role="status">Loading attendance report…</p>
      )}
    </main>
  );
}
