import React from "react";
import Icon from "@/components/ui/Icon";
import usePrintView from "@/hooks/usePrintView";
import {
  text,
  employeeName,
  employeeLabel,
  sectorName,
  statusLabel,
  requestType,
  requestedTime,
  workflowStage,
} from "./attendanceRequestFields";
import AttendanceRequestDetailSection from "./components/AttendanceRequestDetailSection";
import "@/components/ui/BackButton.css";
export default function AttendanceRequestDetails({ row, onBack, actions }) {
  const { printRef, printView, printFrame } = usePrintView({
    title: `Attendance request · ${employeeName(row)}`,
    printStyles:
      "@page {size:A4 portrait;margin:8mm;} .employee-profile,.employee-detail-section {background:white;color:black;border:1px solid #bbb;break-inside:avoid;} .employee-detail-section dt {color:#555;} .shared-print-signatures {margin-top:20pt;}",
  });
  return (
    <div className="employee-details-page">
      <header className="employee-page-heading">
        <div>
          <h1>Attendance request details</h1>
          <p>Requested times, device eligibility and approval workflow.</p>
        </div>
        <div className="employee-heading-actions">
          <button
            type="button"
            className="employee-button back-arrow-button"
            onClick={onBack}
          >
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </button>
          <button type="button" className="employee-button" onClick={printView}>
            <Icon icon="heroicons:printer" />
            Print
          </button>
          {actions}
        </div>
      </header>
      <div ref={printRef} className="employee-print-view">
        <section className="employee-profile">
          <span className="employee-eyebrow">REQUEST #{row.id}</span>
          <div>
            <h2>{employeeName(row)}</h2>
            <p>
              {sectorName(row)} · {text(row.attDate)}
            </p>
          </div>
          <span className="request-status" data-status={row.status}>
            {statusLabel(row.status)}
          </span>
        </section>
        <div className="employee-detail-grid">
          <AttendanceRequestDetailSection
            title="Employee & team"
            fields={[
              ["Employee", employeeLabel(row)],
              ["Sector", sectorName(row)],
              ["Designation", row.employee?.designation],
              ["Department", row.employee?.department],
            ]}
          />
          <AttendanceRequestDetailSection
            title="Schedule & request"
            fields={[
              ["Date", row.attDate],
              ["Requested in time", row.requestedInTime],
              ["Requested out time", row.requestedOutTime],
              ["Requested time", requestedTime(row)],
              ["Request type", requestType(row)],
            ]}
          />
          <AttendanceRequestDetailSection
            title="Device & reason"
            fields={[
              ["Device type", row.deviceType],
              ["Reason", row.reason],
              [
                "Device approval",
                row.deviceApproval?.eligible === false
                  ? "Blocked"
                  : row.deviceApproval?.eligible === true
                    ? "Eligible"
                    : "—",
              ],
              ["Device approval message", row.deviceApproval?.message],
            ]}
          />
          <AttendanceRequestDetailSection
            title="Approval workflow"
            fields={[
              ["Status", statusLabel(row.status)],
              ["Workflow", workflowStage(row)],
              [
                "Team leader action",
                row.canSupervisorAct ? "Available" : "No pending action",
              ],
              ["HR approve", row.canHrApprove ? "Available" : "Unavailable"],
              ["HR reject", row.canHrReject ? "Available" : "Unavailable"],
            ]}
          />
        </div>
      </div>
      {printFrame}
    </div>
  );
}
