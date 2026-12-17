import { useEffect, useState } from "react";
import EmployeeService from "@/services/EmployeeService";
import { employeeName } from "../providentFundFields";

// Employee dropdown-এর choices load করে এবং retry-তে পুনরায় আনে।
export default function useFundEmployees(choiceRetry) {
  const [employees, setEmployees] = useState([]);
  const [choiceError, setChoiceError] = useState("");

  // Employee list load করে; page ছেড়ে গেলে stale update ঠেকায়।
  useEffect(() => {
    let active = true;
    new EmployeeService()
      .getEmpList()
      .then((rows) => {
        if (!active) return;
        setEmployees(
          (rows || []).map((row) => ({
            value: String(row.id),
            label: `${employeeName({ employee: row })} (${row.emp_id})`,
          }))
        );
        setChoiceError("");
      })
      .catch(() => {
        if (active) setChoiceError("Unable to load employees.");
      });
    return () => {
      active = false;
    };
  }, [choiceRetry]);

  return { employees, choiceError };
}
