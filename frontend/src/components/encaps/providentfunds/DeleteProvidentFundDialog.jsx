import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import ProvidentFundService from "@/services/ProvidentFundService";
const remove = (id) => new ProvidentFundService().delete(id);
export default function DeleteProvidentFundDialog(props) {
  return (
    <GlobalDeleteConfirmation
      {...props}
      title="Delete provident fund"
      name={props.name || "this provident fund"}
      onDelete={remove}
    />
  );
}
