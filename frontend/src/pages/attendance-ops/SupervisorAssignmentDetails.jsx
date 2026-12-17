import React from "react";
import Icon from "@/components/ui/Icon";
import usePrintView from "@/hooks/usePrintView";
import {
  text,
  personLabel,
  leaderName,
  subordinateName,
  sectorName,
} from "./supervisorFields";
import SupervisorAssignmentDetailSection from "./components/SupervisorAssignmentDetailSection";
import "@/components/ui/BackButton.css";
export default function SupervisorAssignmentDetails({
  row,
  onBack,
  actions,
  status,
}) {
  const { printRef, printView, printFrame } = usePrintView({
    title: `Supervisor assignment · ${subordinateName(row)}`,
    printStyles:
      "@page{size:A4 portrait;margin:8mm;} .employee-profile,.employee-detail-section{background:white;color:black;border:1px solid #bbb;break-inside:avoid;} .employee-detail-section dt{color:#555;}.shared-print-signatures{margin-top:20pt;}",
  });
  return (
    <div className="employee-details-page supervisor-workspace">
      <header className="employee-page-heading">
        <div>
          <h1>Supervisor assignment details</h1>
          <p>Reporting line, effective dates and assignment information.</p>
        </div>
        <div className="employee-heading-actions">
          <button
            className="employee-button back-arrow-button"
            type="button"
            onClick={onBack}
          >
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </button>
          <button className="employee-button" type="button" onClick={printView}>
            <Icon icon="heroicons:printer" />
            Print
          </button>
          {actions}
        </div>
      </header>
      <div ref={printRef} className="employee-print-view">
        <section className="employee-profile">
          <span className="employee-eyebrow">ASSIGNMENT #{row.id}</span>
          <div>
            <h2>{subordinateName(row)}</h2>
            <p>
              Reports to {leaderName(row)} · {sectorName(row)}
            </p>
          </div>
          {status || (
            <span className="supervisor-status" data-status={row.status}>
              {text(row.status)}
            </span>
          )}
        </section>
        <div className="employee-detail-grid">
          <SupervisorAssignmentDetailSection
            title="Team leader"
            fields={[
              ["Employee", personLabel(row.leader)],
              ["Sector", sectorName(row)],
            ]}
          />
          <SupervisorAssignmentDetailSection
            title="Subordinate"
            fields={[
              ["Employee", personLabel(row.subordinate)],
              ["Sector", sectorName(row)],
            ]}
          />
          <SupervisorAssignmentDetailSection
            title="Effective period"
            fields={[
              ["Effective from", row.effectiveFrom],
              ["Effective to", row.effectiveTo || "Open"],
              ["Status", row.status],
            ]}
          />
          <SupervisorAssignmentDetailSection
            title="Assignment information"
            fields={[
              ["Assignment ID", row.id],
              ["Note", row.note],
            ]}
          />
        </div>
      </div>
      {printFrame}
    </div>
  );
}
