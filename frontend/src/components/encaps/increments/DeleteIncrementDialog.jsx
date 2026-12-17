import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import IncrementService from "@/services/IncrementService";
const remove = (id) => new IncrementService().delete(id);
export default function DeleteIncrementDialog(props) {
  return (
    <GlobalDeleteConfirmation
      {...props}
      title="Delete increment"
      name={props.name || "this increment"}
      onDelete={remove}
    />
  );
}
