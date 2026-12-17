import { useSearchParams } from "react-router-dom";
import NewLeaveStockIndex from "./NewLeaveStockIndex";
export default function NewLeaveStockPrint() {
  const [params] = useSearchParams();
  return (
    <NewLeaveStockIndex
      initialPrint
      initialFilters={{
        employee: params.get("filterEmployee") || "",
        year: params.get("filterLvYear") || "",
        type: params.get("filterLvType") || "",
        from: params.get("form") || "",
        to: params.get("to") || "",
      }}
    />
  );
}
