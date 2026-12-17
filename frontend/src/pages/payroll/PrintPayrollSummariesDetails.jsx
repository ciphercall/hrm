import { useLocation } from "react-router-dom";
import PayrollSummaryDetails from "./PayrollSummaryDetails";
export default function PrintPayrollSummariesDetails() {
  const { state } = useLocation();
  return (
    <PayrollSummaryDetails
      initialPrint
      initialRows={Array.isArray(state) ? state : undefined}
    />
  );
}
