import { useSearchParams } from "react-router-dom";
import BonusReports from "./BonusReports";
export default function PrintBonus() {
  const [params] = useSearchParams();
  return (
    <BonusReports
      initialPrint
      initialFilters={{
        employee: params.get("filterEmployee") || "",
        sector: params.get("filterSector") || "",
        category: params.get("filterBonusCategory") || "",
        type: params.get("filterBonusType") || "",
        status: (params.get("filterStatus") || "").toLowerCase(),
        from: params.get("start") || "",
        to: params.get("end") || "",
      }}
    />
  );
}
