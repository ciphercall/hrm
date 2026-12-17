import { detailFields } from "../../attendanceFields";

// Attendance index-এর expandable row-তে record-এর অতিরিক্ত field দেখায়।
export default function AttendanceExpandedDetails({ data }) {
  return (
    <div className="attendance-expanded">
      {detailFields.map((field) => (
        <div key={field.key}>
          <strong>{field.label}</strong>
          <p>{field.value(data)}</p>
        </div>
      ))}
    </div>
  );
}
