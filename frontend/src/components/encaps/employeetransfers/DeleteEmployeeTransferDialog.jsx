import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import EmployeeTransferService from "@/services/EmployeeTransferService";
const remove = (id) => new EmployeeTransferService().delete(id);
export default function DeleteEmployeeTransferDialog(props) {
  return (
    <GlobalDeleteConfirmation
      {...props}
      name={props.name || "this transfer"}
      title="Delete employee transfer"
      onDelete={remove}
    />
  );
}
