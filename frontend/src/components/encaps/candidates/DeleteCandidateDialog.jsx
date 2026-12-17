import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import CandidateService from "@/services/CandidateService";
const remove = (id) => new CandidateService().delete(id);
export default function DeleteCandidateDialog(props) {
  return (
    <GlobalDeleteConfirmation
      {...props}
      name={props.name || "this candidate"}
      title="Delete candidate"
      onDelete={remove}
    />
  );
}
