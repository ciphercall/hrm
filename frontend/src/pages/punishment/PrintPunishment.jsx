import React from "react";
import { useSearchParams } from "react-router-dom";
import PunishmentIndex from "./PunishmentIndex";
export default function PrintPunishment() {
  const [params] = useSearchParams();
  return (
    <PunishmentIndex
      initialPrint
      initialFilters={{
        employee: params.get("filterEmployee") || "",
        status: params.get("filterStatus") || "",
        start: params.get("start") || "",
        end: params.get("end") || "",
      }}
    />
  );
}
