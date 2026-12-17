import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import HolidayService from "@/services/HolidayService";
import { holidayName, statusOptions } from "@/pages/holiday/holidayFields";
const update = (id, status) => new HolidayService().updateStatus(id, status);
export default function UpdateHolidayStatus(props) {
  return (
    <GlobalStatusUpdate
      {...props}
      title="Holiday status update"
      options={statusOptions}
      onUpdate={update}
      recordLabel={holidayName}
    />
  );
}
