import React from "react";
import {
  incrementName,
  employeeName,
  money,
  value,
  dateLabel,
} from "../incrementFields";
import { sectorLabelOf } from "../../../utils/sectorDisplay.js";

// Detail section-এ label ও formatted value একই layout-এ দেখায়।
function Section({ title, fields }) {
  return (
    <section className="employee-detail-section">
      <h2>{title}</h2>
      <dl>
        {fields.map(([label, input]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value(input)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

// Employee, salary ও approval information এক print-friendly content-এ সাজায়।
export default function IncrementDetailsContent({ row }) {
  return (
    <>
      <section className="employee-profile">
        <span className="employee-eyebrow">INCREMENT #{row.id}</span>
        <div>
          <h2>{employeeName(row)}</h2>
          <p>
            {value(row.employee?.emp_id)} · {incrementName(row)}
          </p>
        </div>
        <span className="employee-status">{value(row.status)}</span>
      </section>
      <div className="employee-detail-grid">
        <Section
          title="Employee & assignment"
          fields={[
            ["Employee", employeeName(row)],
            ["Employee ID", row.employee?.emp_id],
            ["Company", row.company?.nameEn],
            ["Sector", sectorLabelOf(row.sector)],
            ["Current designation", row.currDeg],
            ["New designation", row.designation?.name],
          ]}
        />
        <Section
          title="Salary change"
          fields={[
            ["Current salary", money(row.currSalary)],
            ["Increment amount", money(row.incAmount)],
            ["New salary", money(row.totalSalary)],
            ["Service amount", money(row.serviceBill)],
          ]}
        />
        <Section
          title="Schedule & approval"
          fields={[
            ["Increment date", dateLabel(row.incDate)],
            ["Joining date", dateLabel(row.jDate)],
            ["Created by", row.crBy],
            ["Approved by", row.appBy],
            ["Status", row.status],
          ]}
        />
        <Section
          title="Increment information"
          fields={[
            ["Title", row.incTitle],
            ["Note", row.incNote],
          ]}
        />
      </div>
    </>
  );
}
