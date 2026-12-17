import { useSearchParams } from "react-router-dom";
import PayrollSummaries from "./PayrollSummaries";
export default function PrintPayrollSummaries() {
  const [p] = useSearchParams();
  return (
    <PayrollSummaries
      initialPrint
      initialFilters={{
        sector: p.get("filterSector") || "",
        month: p.get("month") || "",
        year: p.get("year") || "",
      }}
    />
  );
}
