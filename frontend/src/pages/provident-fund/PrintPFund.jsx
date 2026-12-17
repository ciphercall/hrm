import { useSearchParams } from "react-router-dom";
import ProvidentFundIndex from "./ProvidentFundIndex";
export default function PrintPFund() {
  const [p] = useSearchParams();
  return (
    <ProvidentFundIndex
      initialPrint
      initialFilters={{
        employee: p.get("filterEmployee") || "",
        amount: p.get("filterPfAmountTotal") || "",
        status: p.get("filterStatus") || "",
        start: p.get("start") || "",
        end: p.get("end") || "",
      }}
    />
  );
}
