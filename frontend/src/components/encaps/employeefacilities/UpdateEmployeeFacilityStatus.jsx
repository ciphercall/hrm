import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import EmployeeFacilityService from "@/services/EmployeeFacilityService";
import {
  employeeName,
  statusOptions,
} from "@/pages/employee-facility/facilityFields";
const update = (id, status) =>
  new EmployeeFacilityService().updateStatus(id, status);
export default function UpdateEmployeeFacilityStatus(props) {
  return (
    <GlobalStatusUpdate
      {...props}
      title="Facility status update"
      options={statusOptions}
      onUpdate={update}
      recordLabel={employeeName}
    />
  );
}
