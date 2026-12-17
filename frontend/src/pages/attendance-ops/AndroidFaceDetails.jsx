import React from "react";
import Icon from "@/components/ui/Icon";
import usePrintView from "@/hooks/usePrintView";
import {
  text,
  employeeName,
  deviceName,
  registeredAt,
  primary,
  status,
} from "./androidFaceFields";
import AndroidFaceDetailSection from "./components/AndroidFaceDetailSection";
import "@/components/ui/BackButton.css";
export default function AndroidFaceDetails({ row, onBack }) {
  const { printRef, printView, printFrame } = usePrintView({
    title: `Android face registration · ${employeeName(row)}`,
    printStyles:
      "@page{size:A4 portrait;margin:8mm;} .employee-profile,.employee-detail-section{background:white;color:black;border:1px solid #bbb;break-inside:avoid;} .employee-detail-section dt{color:#555;} .shared-print-signatures{margin-top:20pt;}",
  });
  return (
    <div className="employee-details-page">
      <header className="employee-page-heading">
        <div>
          <h1>Android face registration details</h1>
          <p>Employee identity, device binding and registration information.</p>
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
        </div>
      </header>
      <div ref={printRef} className="employee-print-view">
        <section className="employee-profile">
          <span className="employee-eyebrow">REGISTRATION #{row.id}</span>
          <div>
            <h2>{employeeName(row)}</h2>
            <p>
              {text(row.employee?.emp_id)} · {deviceName(row)}
            </p>
          </div>
          <span className="android-face-status" data-status={status(row)}>
            {status(row)}
          </span>
        </section>
        <div className="employee-detail-grid">
          <AndroidFaceDetailSection
            title="Employee identity"
            fields={[
              ["Employee", employeeName(row)],
              ["Employee model ID", row.employee?.id],
              ["Employee code", row.employee?.emp_id],
            ]}
          />
          <AndroidFaceDetailSection
            title="Device binding"
            fields={[
              ["Device", deviceName(row)],
              ["Identifier", row.deviceIdentifier],
              ["ZKTeco PIN", row.zktecoPin],
            ]}
          />
          <AndroidFaceDetailSection
            title="Capture & registration"
            fields={[
              ["Captures", row.captureCount ?? 0],
              ["Registered at", registeredAt(row)],
              ["Updated at", row.updatedAt],
            ]}
          />
          <AndroidFaceDetailSection
            title="Status & sync"
            fields={[
              ["Status", status(row)],
              [
                "Primary registration",
                row.isPrimary == null ? "—" : primary(row) ? "Yes" : "No",
              ],
              ["Source", "Synced from Android"],
            ]}
          />
        </div>
      </div>
      {printFrame}
    </div>
  );
}
