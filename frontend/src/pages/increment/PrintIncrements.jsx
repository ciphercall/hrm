import { useSearchParams } from "react-router-dom";
import IncrementIndex from "./IncrementIndex";
export default function PrintIncrements() {
  const [p] = useSearchParams();
  return (
    <IncrementIndex
      initialPrint
      initialFilters={{
        employee: p.get("filterEmployee") || "",
        sector: p.get("filterSector") || "",
        status: p.get("filterStatus") || "",
        start: p.get("start") || "",
        end: p.get("end") || "",
      }}
    />
  );
}
