import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import NewLeaveAdjustmentService from "@/services/NewLeaveAdjustmentService";
export default function DeleteAdjustmentDialog(props) {
  return (
    <GlobalDeleteConfirmation
      {...props}
      title="Delete leave adjustment"
      onDelete={(id) => new NewLeaveAdjustmentService().delete(id)}
    />
  );
}
