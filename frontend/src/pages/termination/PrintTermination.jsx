import React from "react";
import { useSearchParams } from "react-router-dom";
import TerminationIndex from "./TerminationIndex";
export default function PrintTermination() {
  const [params] = useSearchParams();
  return (
    <TerminationIndex
      initialPrint
      initialFilters={{
        employee: params.get("filterEmployee") || "",
        sector: params.get("filterSector") || "",
        type: params.get("filterTerminationType") || "",
        status: params.get("filterStatus") || "",
        start: params.get("start") || "",
        end: params.get("end") || "",
      }}
    />
  );
}
