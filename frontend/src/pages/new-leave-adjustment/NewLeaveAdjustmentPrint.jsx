import { useSearchParams } from "react-router-dom";
import NewLeaveAdjustmentIndex from "./NewLeaveAdjustmentIndex";
export default function NewLeaveAdjustmentPrint() {
  const [params] = useSearchParams();
  return (
    <NewLeaveAdjustmentIndex
      initialPrint
      initialFilters={{
        employee: params.get("filterEmployee") || "",
        year: params.get("filterLvYear") || "",
        type: params.get("filterLvType") || "",
        status: params.get("filterStatus") || "",
        from: params.get("fromDate") || "",
        to: params.get("toDate") || "",
      }}
    />
  );
}
