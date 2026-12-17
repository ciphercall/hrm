import { useSearchParams } from "react-router-dom";
import NewLeaveLedgerIndex from "./NewLeaveLedgerIndex";
export default function NewLeaveLedgerPrint() {
  const [params] = useSearchParams();
  return (
    <NewLeaveLedgerIndex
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
