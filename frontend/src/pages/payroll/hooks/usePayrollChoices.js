import { useEffect, useState } from "react";
import EmployeeService from "@/services/EmployeeService";
import SectorService, { sectorLabel } from "@/services/SectorService";

// Payroll filter-এর employee ও sector choices একসঙ্গে load করে।
export default function usePayrollChoices(retry) {
  const [employees, setEmployees] = useState([]),
    [sectors, setSectors] = useState([]);
  const [error, setError] = useState("");
  // Promise pair একসঙ্গে resolve হলে dropdown-গুলো একই response cycle-এ update হয়।
  useEffect(() => {
    let active = true;
    Promise.all([
      new EmployeeService().getEmpList(),
      new SectorService().getSecList(),
    ])
      .then(([people, units]) => {
        if (!active) return;
        setEmployees(
          (people || []).map((row) => ({
            value: String(row.id),
            label: `${[row.first_name, row.last_name].filter(Boolean).join(" ")} (${row.emp_id})`,
          }))
        );
        setSectors(
          (units || []).map((row) => ({
            value: String(row.id),
            label: sectorLabel(row),
            code: row.sectorCode,
          }))
        );
        setError("");
      })
      .catch(() => {
        if (active) setError("Unable to load employee and sector choices.");
      });
    return () => {
      active = false;
    };
  }, [retry]);
  return { employees, sectors, error };
}
