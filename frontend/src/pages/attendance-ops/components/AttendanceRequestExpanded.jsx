import { detailFields } from "../attendanceRequestFields";

// expandable table row-তে attendance request-এর অতিরিক্ত field দেখায়।
export default function AttendanceRequestExpanded({ data }) {
  return (
    <div className="attendance-request-expanded">
      {detailFields.map((field) => (
        <div key={field.key}>
          <strong>{field.label}</strong>
          <p>{field.value(data)}</p>
        </div>
      ))}
    </div>
  );
}
