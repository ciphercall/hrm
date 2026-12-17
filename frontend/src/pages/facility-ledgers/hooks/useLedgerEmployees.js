import { useEffect, useState } from "react";
import EmployeeService from "@/services/EmployeeService";
import { employeeName } from "../ledgerFields";

// Ledger employee selector-এর employee choices load করে এবং retry support দেয়।
export default function useLedgerEmployees() {
  const [employees, setEmployees] = useState([]),
    [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  // Employee list load করে এবং unmount হলে stale state update আটকায়।
  useEffect(() => {
    let active = true;
    new EmployeeService()
      .getEmpFoundList()
      .then((data) => {
        if (!active) return;
        setEmployees(
          (data || []).map((row) => ({
            value: String(row.id),
            label: employeeName({ employee: row }),
          }))
        );
        setError("");
      })
      .catch(() => {
        if (active) setError("Unable to load employees.");
      });
    return () => {
      active = false;
    };
  }, [retry]);
  return { employees, error, retry: () => setRetry((n) => n + 1) };
}
