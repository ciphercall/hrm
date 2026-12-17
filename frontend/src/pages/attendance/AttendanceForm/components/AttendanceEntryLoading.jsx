import { attendanceFormContent as content } from "../config/attendanceFormContent";

/** Edit record load হওয়ার সময় আগের skeleton placeholder দেখায়। */
export default function AttendanceEntryLoading() {
  return (
    <div role="status" className="employee-form-skeleton">
      {content.loadingAttendance}
      {Array.from({ length: 5 }, (_, index) => (
        <span key={index} />
      ))}
    </div>
  );
}
