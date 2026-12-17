import React from "react";
import Icon from "@/components/ui/Icon";
import usePrintView from "@/hooks/usePrintView";
import {
  deviceName,
  deviceType,
  sectorName,
  ownerName,
  userCount,
} from "./deviceFields";
import AttendanceDeviceDetailSection from "./components/AttendanceDeviceDetailSection";
import "@/components/ui/BackButton.css";
export default function AttendanceDeviceDetails({
  row,
  onBack,
  actions,
  status,
}) {
  const { printRef, printView, printFrame } = usePrintView({
    title: `Attendance device · ${deviceName(row)}`,
    printStyles:
      "@page{size:A4 portrait;margin:8mm;} .employee-profile,.employee-detail-section{background:white;color:black;border:1px solid #bbb;break-inside:avoid;} .employee-detail-section dt{color:#555;} .shared-print-signatures{margin-top:20pt;}",
  });
  return (
    <div className="employee-details-page">
      <header className="employee-page-heading">
        <div>
          <h1>Attendance device details</h1>
          <p>
            Device identity, sector assignment, activity and approval
            information.
          </p>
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
          <span className="employee-eyebrow">DEVICE #{row.id}</span>
          <div>
            <h2>{deviceName(row)}</h2>
            <p>
              {deviceType(row)} · {sectorName(row)}
            </p>
          </div>
          {status}
        </section>
        <div className="employee-detail-grid">
          <AttendanceDeviceDetailSection
            title="Device identity"
            fields={[
              ["Name", deviceName(row)],
              ["Code", row.deviceCode],
              ["Identifier", row.deviceIdentifier],
              ["Type", deviceType(row)],
            ]}
          />
          <AttendanceDeviceDetailSection
            title="Assignment"
            fields={[
              ["Sector", sectorName(row)],
              ["Owner", ownerName(row)],
              ["Owner ID", row.ownerEmployee?.emp_id ?? row.ownerEmployee?.id],
            ]}
          />
          <AttendanceDeviceDetailSection
            title="Activity"
            fields={[
              ["Last seen", row.lastSeen],
              ["Requests", row.requestCount ?? 0],
              [
                row.deviceType === "zkteco"
                  ? "Registered users"
                  : "Registered faces",
                userCount(row),
              ],
            ]}
          />
          <AttendanceDeviceDetailSection
            title="Approval"
            fields={[
              ["Status", row.status],
              [
                "Sector required",
                row.approvalRequirement?.requiresSector ? "Yes" : "No",
              ],
              ["Requirement", row.approvalRequirement?.message],
            ]}
          />
        </div>
      </div>
      {printFrame}
    </div>
  );
}
