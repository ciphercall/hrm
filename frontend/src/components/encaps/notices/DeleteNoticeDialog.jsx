import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import NoticeService from "@/services/NoticeService";
const remove = (id) => new NoticeService().delete(id);
export default function DeleteNoticeDialog(props) {
  return (
    <GlobalDeleteConfirmation
      {...props}
      title="Delete notice"
      name={props.name || "this notice"}
      onDelete={remove}
    />
  );
}
