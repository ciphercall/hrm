import { text } from "../deviceFields";

// detail page-এর একটি তথ্য group-কে একই definition-list layout-এ দেখায়।
export default function AttendanceDeviceDetailSection({ title, fields }) {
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
