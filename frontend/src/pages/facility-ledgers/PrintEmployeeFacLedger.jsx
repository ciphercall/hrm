import React from "react";
import { useSearchParams } from "react-router-dom";
import EmpFacLedger from "./EmpFacLedger";
export default function PrintEmployeeFacLedger() {
  const [params] = useSearchParams();
  return (
    <EmpFacLedger
      initialPrint
      initialFilters={{
        employee: params.get("filterEmployee") || "",
        start: params.get("start") || "",
        end: params.get("end") || "",
      }}
    />
  );
}
