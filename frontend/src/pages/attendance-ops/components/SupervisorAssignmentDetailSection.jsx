import { text } from "../supervisorFields";

// assignment detail-এর একটি তথ্য section label/value আকারে render করে।
export default function SupervisorAssignmentDetailSection({ title, fields }) {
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
