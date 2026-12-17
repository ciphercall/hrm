import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import HolidayService from "@/services/HolidayService";
const remove = (id) => new HolidayService().delete(id);
export default function DeleteHolidayDialog(props) {
  return (
    <GlobalDeleteConfirmation
      {...props}
      title="Delete holiday"
      name={props.name || "this holiday"}
      onDelete={remove}
    />
  );
}
