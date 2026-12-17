import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import LeaveService from "@/services/LeaveService";
import { employeeName, statusOptions } from "@/pages/leave/leaveFields";
export default function UpdateLeaveStatus(props) {
  return (
    <GlobalStatusUpdate
      {...props}
      title="Leave status update"
      options={statusOptions}
      onUpdate={(id, status) => new LeaveService().updateStatus(id, status)}
      recordLabel={employeeName}
    />
  );
}
