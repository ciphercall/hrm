import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import AttendanceService from "@/services/AttendanceService";
const remove = (id) => new AttendanceService().delete(id);
export default function DeleteAttendanceDialog(props) {
  return (
    <GlobalDeleteConfirmation
      {...props}
      name={props.name || "this attendance"}
      title="Delete attendance"
      onDelete={remove}
    />
  );
}
