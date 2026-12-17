import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import EmployeeFacilityService from "@/services/EmployeeFacilityService";
const remove = (id) => new EmployeeFacilityService().delete(id);
export default function DeleteEmployeeFacilityDialog(props) {
  return (
    <GlobalDeleteConfirmation
      {...props}
      name={props.name || "this facility"}
      title="Delete employee facility"
      onDelete={remove}
    />
  );
}
