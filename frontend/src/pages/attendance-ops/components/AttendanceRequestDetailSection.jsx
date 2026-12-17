import { text } from "../attendanceRequestFields";

// request detail-এর প্রতিটি section-এ label ও value consistentভাবে দেখায়।
export default function AttendanceRequestDetailSection({ title, fields }) {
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
