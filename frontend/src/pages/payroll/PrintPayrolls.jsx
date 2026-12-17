import { useSearchParams } from "react-router-dom";
import PayrollIndex from "./PayrollIndex";
export default function PrintPayrolls() {
  const [p] = useSearchParams();
  // URL filter values report view-এ initial criteria হিসেবে পাঠায়।
  return (
    <PayrollIndex
      initialPrint
      initialFilters={{
        employee: p.get("filterEmployee") || "",
        sector: p.get("filterSector") || "",
        serviceBill: p.get("filterServiceBill") || "",
        status: p.get("filterStatus") || "",
      }}
    />
  );
}
