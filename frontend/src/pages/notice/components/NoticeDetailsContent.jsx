import React from "react";
import ImagePreview from "@/components/ui/ImagePreview";
import fallbackImage from "@/assets/images/avatar/no-image.svg";
import { noticeName, value, departmentName, dateLabel } from "../noticeFields";

// একই field renderer screen ও print view-এর notice details সাজায়।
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

// Notice image, scope, schedule ও content-কে পৃথক detail section-এ দেখায়।
export default function NoticeDetailsContent({ row }) {
  return (
    <>
      <section className="employee-profile">
        <ImagePreview
          src={row.image}
          fallback={fallbackImage}
          className="notice-profile-image"
          label={noticeName(row)}
        />
        <span className="employee-eyebrow">{value(row.noticeId)}</span>
        <div>
          <h2>{noticeName(row)}</h2>
          <p>
            {value(row.nType)} · {departmentName(row)}
          </p>
        </div>
        <span className="employee-status">{value(row.status)}</span>
      </section>
      <div className="employee-detail-grid">
        <Section
          title="Notice information"
          fields={[
            ["Notice name", row.nTitle],
            ["Notice type", row.nType],
          ]}
        />
        <Section
          title="Department & status"
          fields={[
            ["Department", departmentName(row)],
            ["Status", row.status],
            ["Created by", row.crBy],
          ]}
        />
        <Section
          title="Schedule"
          fields={[
            ["Start date", dateLabel(row.postDate)],
            ["End date", dateLabel(row.endDate)],
          ]}
        />
        <Section title="Description" fields={[["Description", row.content]]} />
      </div>
    </>
  );
}
