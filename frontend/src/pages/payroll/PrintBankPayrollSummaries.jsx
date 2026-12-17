import React from "react";
import { useSearchParams } from "react-router-dom";
import BankPayrollSummaries from "./BankPayrollSummaries";
export default function PrintBankPayrollSummaries() {
  const [params] = useSearchParams();
  const parts = (params.get("month") || "").split("-");
  const year = /^\d{4}$/.test(parts[0]) ? parts[0] : "";
  const month =
    Number(parts[1]) >= 1 && Number(parts[1]) <= 12
      ? String(Number(parts[1]))
      : "";
  return (
    <BankPayrollSummaries
      initialPrint
      initialFilters={{
        sectors: (params.get("sectorId") || "").split(",").filter(Boolean),
        year: month ? year : "",
        month: year ? month : "",
        paymentMethod: params.get("paymentMethod") || "",
      }}
    />
  );
}
