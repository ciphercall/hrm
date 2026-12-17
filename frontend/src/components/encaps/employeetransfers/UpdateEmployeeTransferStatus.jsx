import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import EmployeeTransferService from "@/services/EmployeeTransferService";
import {
  employeeName,
  statusOptions,
} from "@/pages/employee-transfer/transferFields";
const update = (id, status) =>
  new EmployeeTransferService().updateStatus(id, status);
export default function UpdateEmployeeTransferStatus(props) {
  return (
    <GlobalStatusUpdate
      {...props}
      title="Employee transfer status update"
      options={statusOptions}
      onUpdate={update}
      recordLabel={employeeName}
    />
  );
}
