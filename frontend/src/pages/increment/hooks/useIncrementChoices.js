import { useEffect, useState } from "react";
import EmployeeService from "@/services/EmployeeService";
import CompanyService from "@/services/CompanyService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import DesignationService from "@/services/DesignationService";
import { employeeName } from "../incrementFields";

// Form-এর employee, company, sector ও designation dropdown data load করে।
export default function useIncrementChoices(choiceRetry) {
  const [choices, setChoices] = useState({
    employeeId: [],
    companyId: [],
    sectorId: [],
    newDeg: [],
  });
  const [choiceError, setChoiceError] = useState("");

  // চারটি lookup একসাথে আনে, যাতে সব dropdown একই retry-তে refresh হয়।
  useEffect(() => {
    let active = true;
    Promise.all([
      new EmployeeService().getEmpList(),
      new CompanyService().getAll(),
      new SectorService().getSecList(),
      new DesignationService().getAll(),
    ])
      .then(([employees, companies, sectors, designations]) => {
        if (!active) return;
        setChoices({
          employeeId: employees.map((row) => ({
            value: String(row.id),
            label: `${employeeName({ employee: row })} (${row.emp_id})`,
          })),
          companyId: companies.map((row) => ({
            value: String(row.id),
            label: row.nameEn,
          })),
          sectorId: sectors.map((row) => ({
            value: String(row.id),
            label: sectorLabel(row),
            code: row.sectorCode,
          })),
          newDeg: designations.map((row) => ({
            value: String(row.id),
            label: [row.name, row.department?.name].filter(Boolean).join(" · "),
          })),
        });
        setChoiceError("");
      })
      .catch(() => {
        if (active)
          setChoiceError("Unable to load employee and assignment choices.");
      });
    return () => {
      active = false;
    };
  }, [choiceRetry]);

  return { choices, choiceError };
}
