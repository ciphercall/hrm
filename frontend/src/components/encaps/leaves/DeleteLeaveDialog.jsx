import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import LeaveService from "@/services/LeaveService";
export default function DeleteLeaveDialog(props) {
  return (
    <GlobalDeleteConfirmation
      {...props}
      title="Delete leave"
      onDelete={(id) => new LeaveService().delete(id)}
    />
  );
}
