import React from "react";
import {
  dateLabel,
  employeeName,
  relationName,
  value,
} from "../transferFields";

// একটি details card-এর label/value জোড়া দেখায়।
function TransferDetailSection({ title, fields }) {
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

// Transfer-এর employee, destination, schedule ও approval তথ্যকে group করে।
export default function TransferDetailsContent({ row }) {
  return (
    <>
      <section className="employee-profile">
        <span className="employee-eyebrow">TRANSFER #{row.id}</span>
        <div>
          <h2>{employeeName(row)}</h2>
          <p>
            {dateLabel(row.transferDate)} · {value(relationName(row, "sector"))}
          </p>
        </div>
        <span className="employee-status">{value(row.status)}</span>
      </section>
      <div className="employee-detail-grid">
        <TransferDetailSection
          title="Employee & transfer"
          fields={[
            ["Employee", employeeName(row)],
            ["Employee code", row.employee?.emp_id],
            ["Employee ID", row.employeeId ?? row.employee?.id],
            ["Transfer ID", row.id],
          ]}
        />
        <TransferDetailSection
          title="Company & role"
          fields={[
            ["Company", relationName(row, "company")],
            ["Department", relationName(row, "department")],
            ["Designation", relationName(row, "designation")],
          ]}
        />
        <TransferDetailSection
          title="Destination & schedule"
          fields={[
            ["Sector", relationName(row, "sector")],
            ["Shift", relationName(row, "shift")],
            ["Transfer date", dateLabel(row.transferDate)],
          ]}
        />
        <TransferDetailSection
          title="Description & approval"
          fields={[
            ["Description", row.description],
            ["Created by", row.crBy],
            ["Approved by", row.appBy],
            ["Status", row.status],
          ]}
        />
      </div>
    </>
  );
}
