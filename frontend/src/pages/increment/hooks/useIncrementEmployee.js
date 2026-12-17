import { useEffect, useRef, useState } from "react";
import EmployeeService from "@/services/EmployeeService";
import { facilityFields, newSalary } from "../incrementFields";

// Employee selection বদলালে facility তথ্য load করে এবং আগের response উপেক্ষা করে।
export default function useIncrementEmployee(setForm) {
  const requestRef = useRef(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Component unmount হলে চলমান request আর form state update করতে পারে না।
  useEffect(
    () => () => {
      requestRef.current += 1;
    },
    []
  );

  // Employee বদলালে assignment clear করে নতুন facility fields বসায়।
  async function loadEmployee(employeeId) {
    const request = ++requestRef.current;
    setError("");
    if (!employeeId) {
      setLoading(false);
      setForm((current) => ({
        ...current,
        employeeId: "",
        currDeg: "",
        newDeg: "",
        companyId: "",
        sectorId: "",
        jDate: "",
        currSalary: "",
        serviceBill: "",
        totalSalary: "",
      }));
      return;
    }
    setLoading(true);
    try {
      const employee = await new EmployeeService().getOne(employeeId);
      if (request !== requestRef.current) return;
      const fields = facilityFields(employee);
      setForm((current) => ({
        ...current,
        ...fields,
        totalSalary: newSalary({ ...current, ...fields }),
      }));
    } catch (err) {
      if (request === requestRef.current)
        setError(err.message || "Unable to load current employee information.");
    } finally {
      if (request === requestRef.current) setLoading(false);
    }
  }

  return { loading, error, setError, loadEmployee };
}
