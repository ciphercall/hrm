import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import InterviewService from "@/services/InterviewService";
const remove = (id) => new InterviewService().delete(id);
export default function DeleteInterviewDialog(props) {
  return (
    <GlobalDeleteConfirmation
      {...props}
      name={props.name || "this interview"}
      title="Delete interview"
      onDelete={remove}
    />
  );
}
