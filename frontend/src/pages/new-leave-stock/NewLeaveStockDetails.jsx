import React from "react";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import usePrintView from "@/hooks/usePrintView";
import { text, employeeName, leaveType, dateLabel } from "./stockFields";
import "@/components/ui/BackButton.css";
function Section({ title, fields }) {
  return (
    <section className="employee-detail-section">
      <h2>{title}</h2>
      <dl>
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{text(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
export default function NewLeaveStockDetails({ row, onBack }) {
  const { printRef, printView, printFrame } = usePrintView({
    title: `Leave stock · ${employeeName(row)}`,
    printStyles:
      "@page{size:A4 portrait;margin:8mm;} .employee-profile,.employee-detail-section{background:white;color:black;border:1px solid #bbb;break-inside:avoid;} .employee-detail-section dt{color:#555;}",
  });
  return (
    <div className="employee-details-page">
      <header className="employee-page-heading">
        <div>
          <h1>LEAVE STOCK DETAILS</h1>
          <p>Employee entitlement, usage and remaining balance.</p>
        </div>
        <div className="employee-heading-actions">
          <button
            className="employee-button back-arrow-button"
            onClick={onBack}
          >
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </button>
          <Renderer permissions={[permissions.newLeaveStock.print]}>
            <button className="employee-button" onClick={printView}>
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </Renderer>
        </div>
      </header>
      <div ref={printRef} className="employee-print-view">
        <section className="employee-profile">
          <span className="employee-eyebrow">STOCK #{row.id}</span>
          <div>
            <h2>{employeeName(row)}</h2>
            <p>
              {text(row.employee?.emp_id)} · {leaveType(row)}
            </p>
          </div>
          <strong>{text(row.balance)} days balance</strong>
        </section>
        <div className="employee-detail-grid">
          <Section
            title="Employee"
            fields={[
              ["Employee", employeeName(row)],
              ["Employee ID", row.employee?.emp_id],
              ["Model ID", row.employee?.id],
            ]}
          />
          <Section
            title="Leave period"
            fields={[
              ["Leave year", row.newLeaveYear?.year],
              ["Leave type", leaveType(row)],
              ["Last updated", dateLabel(row.lastUpdated)],
            ]}
          />
          <Section
            title="Earnings & usage"
            fields={[
              ["Earned", row.earned],
              ["Used", row.used],
            ]}
          />
          <Section
            title="Adjustments & balance"
            fields={[
              ["Adjusted", row.adjusted],
              ["Balance", row.balance],
            ]}
          />
        </div>
      </div>
      {printFrame}
    </div>
  );
}
