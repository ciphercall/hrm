import { value } from "../../attendanceFields";

// Attendance detail view-তে label এবং value-র একটি section সাজায়।
export default function AttendanceDetailSection({ title, fields }) {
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
