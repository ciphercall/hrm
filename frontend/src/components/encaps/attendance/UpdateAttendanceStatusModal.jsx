import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import AttendanceService from "@/services/AttendanceService";
import {
  recordLabel,
  statusOptions,
} from "@/pages/attendance/attendanceFields";
const update = (id, status) => new AttendanceService().updateStatus(id, status);
export default function UpdateAttendanceStatusModal(props) {
  return (
    <GlobalStatusUpdate
      {...props}
      title="Attendance status update"
      options={statusOptions}
      onUpdate={update}
      recordLabel={recordLabel}
    />
  );
}
