import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import PayrollService from "@/services/PayrollService";
const remove = (id) => new PayrollService().delete(id);
export default function DeletePayrollDialog(props) {
  return (
    <GlobalDeleteConfirmation
      {...props}
      title="Delete payroll"
      name={props.name || "this payroll"}
      onDelete={remove}
    />
  );
}
