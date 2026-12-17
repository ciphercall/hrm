import { useSearchParams } from "react-router-dom";
import LeaveIndex from "./LeaveIndex";
export default function PrintLeaves() {
  const [params] = useSearchParams();
  return (
    <LeaveIndex
      initialPrint
      initialFilters={{
        employee: params.get("filterEmployee") || "",
        type: params.get("leaveType") || "",
        status: params.get("filterStatus") || "",
      }}
    />
  );
}
