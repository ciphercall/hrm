import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";

// Services
import EmployeeKpiService from "@/services/EmployeeKpiService";
import { sectorLabelOf } from "../../utils/sectorDisplay.js";
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";

const columns = [
  "ID",
  "Employee",
  "Sector",
  "KPI Person",
  "Select Month",
  "Work Experience Officer",
  "Work Experience Worker",
  "Total Employee Experience",
  "Total Worker Experience",
  "Note",
  "Status",
];

const PrintEmployeeKpis = () => {
  // Employees list
  const [employeekpis, setEmployeeKpis] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterEmployee,
        filterSector,
        filterKpiPerson,
        filterStatus,
        start,
        end;
      // if sp exists then take the values conditionally
      if (sp) {
        filterEmployee = sp.get("filterEmployee");
        filterSector = sp.get("filterSector");
        filterKpiPerson = sp.get("filterKpiPerson");
        filterStatus = sp.get("filterStatus");
        start = sp.get("start");
        end = sp.get("end");
      }
      const data = await new EmployeeKpiService().getAll(
        filterEmployee,
        filterSector,
        filterKpiPerson,
        filterStatus,
        start,
        end
      );
      setEmployeeKpis(data);
    } catch (err) {
      console.log(err);
    }
  }

  function print() {
    window.print();
  }

  // Runs once, to get data
  useEffect(() => {
    // Call with params from URL
    getAll(searchParams);
  }, []);

  return (
    <div>
      <h4 className="text-center">Employee KPI</h4>

      <div className="flex print:hidden gap-4">
        <Button
          onClick={() => print()}
          text={"Print"}
          icon={"heroicons:printer"}
          className="bg-success-600 btn-sm"
          textColor="text-black"
        />
        <Link to="/employee-kpi">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="bg-primary-600 btn-sm"
            textColor="text-black"
          />
        </Link>
      </div>

      <table className="mt-4 min-w-full border border-slate-600 table-fixed dark:border-slate-700 border-collapse">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white">
          {employeekpis.map((kpi, i) => (
            <tr key={i}>
              <Td>{kpi.id}</Td>
              <Td>{kpi.employee?.first_name}</Td>
              <Td>{sectorLabelOf(kpi.sector)}</Td>
              <Td>{kpi.kpiPerson}</Td>
              <Td>{kpi.selectMonth}</Td>
              <Td>{kpi.workExperienceOfficer}</Td>
              <Td>{kpi.workExperienceWorker}</Td>
              <Td>{kpi.totalEmpXp}</Td>
              <Td>{kpi.totalWorkerXp}</Td>
              <Td>{kpi.note}</Td>
              <Td>{kpi.status}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintEmployeeKpis;
