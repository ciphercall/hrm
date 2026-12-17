import React from "react";
import Icon from "@/components/ui/Icon";
import usePrintView from "@/hooks/usePrintView";
import TeamAttendanceDaily, { DailyType } from "./TeamAttendanceDaily";
import {
  text,
  dateLabel,
  dateTime,
  minutes,
  checkInBreakdownEntries,
} from "../../teamAttendanceFields";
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
export default function TeamEmployeeAttendanceView({
  row,
  applied,
  onBack,
  sectorLabel,
}) {
  const { printRef, printView, printFrame } = usePrintView({
    title: `Employee attendance · ${row.employeeName}`,
    printStyles:
      "@page{size:A4 portrait;margin:8mm;} .employee-profile,.employee-detail-section{background:white;color:black;border:1px solid #bbb;break-inside:avoid;} .employee-detail-section dt{color:#555;} .team-print-daily{display:block!important;} .team-print-daily table{width:100%;border-collapse:collapse;font-size:8pt;} .team-print-daily th,.team-print-daily td{border:1px solid #888;padding:4pt;} .team-print-daily tr{break-inside:avoid;} .team-print-daily thead{display:table-header-group;} .shared-print-signatures{margin-top:20pt;}",
  });
  return (
    <div className="employee-details-page">
      <header className="employee-page-heading">
        <div>
          <h1>Employee attendance details</h1>
          <p>
            Attendance summary and daily working times for the applied period.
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
        </div>
      </header>
      <div ref={printRef} className="employee-print-view">
        <section className="employee-profile">
          <span className="employee-eyebrow">EMPLOYEE ID {row.employeeId}</span>
          <div>
            <h2>{text(row.employeeName)}</h2>
            <p>
              {text(row.designationName)} · {sectorLabel}
            </p>
          </div>
        </section>
        <div className="employee-detail-grid">
          <Section
            title="Employee information"
            fields={[
              ["Employee ID", row.employeeId],
              ["Designation", row.designationName],
              ["Joined", dateLabel(row.joiningDate)],
            ]}
          />
          <Section
            title="Attendance summary"
            fields={[
              ["Present", row.summary?.presentCount ?? 0],
              ["Absent", row.summary?.absentCount ?? 0],
              ["Leave", row.summary?.leaveCount ?? 0],
              ["Holiday", row.summary?.holidayCount ?? 0],
            ]}
          />
          <Section
            title="Check-in breakdown"
            fields={checkInBreakdownEntries(row).map(({ label, count }) => [
              label,
              count,
            ])}
          />
          <Section
            title="Working time"
            fields={[
              ["Working days", row.summary?.totalWorkingDays ?? 0],
              ["Working time", minutes(row.summary?.totalWorkingMinutes)],
              ["Late count", row.summary?.lateCount ?? 0],
            ]}
          />
          <Section
            title="Applied schedule"
            fields={[
              ["From date", dateLabel(applied.dateFrom)],
              ["To date", dateLabel(applied.dateTo)],
              ["Office start", applied.officeStart],
              ["Tolerance", `${applied.toleranceMinutes} minutes`],
            ]}
          />
        </div>
        <div data-print-hidden>
          <TeamAttendanceDaily data={row} />
        </div>
        <div className="team-print-daily">
          <h2>Daily attendance</h2>
          <table>
            <thead>
              <tr>
                {["Date", "In", "Out", "Work", "Attendance"].map((label) => (
                  <th key={label}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(row.dailyRows || []).map((daily, index) => (
                <tr key={daily.date || index}>
                  <td>{dateLabel(daily.date)}</td>
                  <td>{dateTime(daily.inTime)}</td>
                  <td>{dateTime(daily.outTime)}</td>
                  <td>{minutes(daily.workMinutes)}</td>
                  <td>
                    <DailyType row={daily} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {printFrame}
    </div>
  );
}
