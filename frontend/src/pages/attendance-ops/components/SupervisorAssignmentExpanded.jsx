import { detailFields } from "../supervisorFields";

// expandable row-তে supervisor assignment-এর পূর্ণ বিবরণ দেখায়।
export default function SupervisorAssignmentExpanded({ data }) {
  return (
    <div className="supervisor-expanded">
      {detailFields.map((field) => (
        <div key={field.key}>
          <strong>{field.label}</strong>
          <p>{field.value(data)}</p>
        </div>
      ))}
    </div>
  );
}
