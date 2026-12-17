import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import LeaveTypeService from "@/services/LeaveTypeService";
export default function DeleteLeaveTypeDialog(props) {
  return (
    <GlobalDeleteConfirmation
      {...props}
      title="Delete leave type"
      onDelete={(id) => new LeaveTypeService().delete(id)}
    />
  );
}
