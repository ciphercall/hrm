import React from "react";
import { useSearchParams } from "react-router-dom";
import BankListIndex from "./BankListIndex";
export default function PrintBankList() {
  const [params] = useSearchParams();
  return (
    <BankListIndex
      initialPrint
      initialFilters={{
        employee: params.get("filterEmployee") || "",
        bank: params.get("filterBankName") || "",
        account: params.get("filterAccountNo") || "",
        status: params.get("filterStatus") || "",
      }}
    />
  );
}
