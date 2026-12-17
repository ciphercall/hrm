import { useEffect, useRef, useState } from "react";
import ProvidentFundService from "@/services/ProvidentFundService";

// Withdrawal mode-এ employee-এর current provident fund balance load করে।
export default function useFundInfo() {
  const requestRef = useRef(0);
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Unmount হলে pending employee balance response বাতিল হিসেবে চিহ্নিত করে।
  useEffect(
    () => () => {
      requestRef.current += 1;
    },
    []
  );

  // Employee selection বদলালে balance fetch করে এবং আগের request উপেক্ষা করে।
  async function loadInfo(employeeId) {
    const request = ++requestRef.current;
    setInfo(null);
    setError("");
    if (!employeeId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await new ProvidentFundService().getInfoWithEmployee(
        employeeId
      );
      if (request !== requestRef.current) return;
      if (!data)
        throw Error("No provident fund information found for this employee.");
      setInfo(data);
    } catch (err) {
      if (request === requestRef.current)
        setError(
          err?.response?.data?.message ||
            err.message ||
            "Unable to load fund balances."
        );
    } finally {
      if (request === requestRef.current) setLoading(false);
    }
  }

  return { info, loading, error, loadInfo };
}
