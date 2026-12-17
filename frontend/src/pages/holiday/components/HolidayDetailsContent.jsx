import React from "react";
import {
  holidayName,
  value,
  departmentName,
  dateLabel,
  duration,
} from "../holidayFields";

// স্ক্রিন ও print view-তে একই field value দেখানোর জন্য detail section তৈরি করে।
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

// holiday তথ্যগুলো আলাদা group-এ সাজায়, তাই print-এর markup-ও একই থাকে।
export default function HolidayDetailsContent({ row }) {
  return (
    <>
      <section className="employee-profile">
        <span className="employee-eyebrow">HOLIDAY #{row.id}</span>
        <div>
          <h2>{holidayName(row)}</h2>
          <p>
            {value(row.holidayType)} · {departmentName(row)}
          </p>
        </div>
        <span className="employee-status">{value(row.status)}</span>
      </section>
      <div className="employee-detail-grid">
        <Section
          title="Holiday information"
          fields={[
            ["Holiday name", row.holidayName],
            ["Holiday type", row.holidayType],
          ]}
        />
        <Section
          title="Department & status"
          fields={[
            ["Department", departmentName(row)],
            ["Status", row.status],
          ]}
        />
        <Section
          title="Schedule"
          fields={[
            ["Start date", dateLabel(row.startDate)],
            ["End date", dateLabel(row.endDate)],
            ["Duration", `${duration(row)} days`],
          ]}
        />
        <Section
          title="Description"
          fields={[["Description", row.description]]}
        />
      </div>
    </>
  );
}
