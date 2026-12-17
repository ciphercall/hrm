import { useEffect, useState } from "react";
import SectorService, { sectorLabel } from '@/services/SectorService';
import EmployeeFacilityService from "@/services/EmployeeFacilityService";
import { errorText } from "./teamAttendanceRequest";

// Sector এবং নির্বাচিত sector-এর approved employee options load করে।
export default function useTeamAttendanceOptions(sectorId, retry) {
  const [sectors, setSectors] = useState([]),
    [employees, setEmployees] = useState([]);
  const [employeeLoading, setEmployeeLoading] = useState(false),
    [sectorError, setSectorError] = useState("");
  const [employeeError, setEmployeeError] = useState("");
  // Sector choices আনে; API error হলে filter UI-তে retry message পাঠায়।
  useEffect(() => {
    let active = true;
    setSectorError("");
    new SectorService()
      .getSecList()
      .then((data) => {
        if (active)
          setSectors(
            (data || []).map((row) => ({
              value: String(row.id),
              label: sectorLabel(row),
            }))
          );
      })
      .catch((cause) => {
        if (active) setSectorError(errorText(cause));
      });
    return () => {
      active = false;
    };
  }, [retry]);
  // Sector change-এ তার employees নতুন করে আনে এবং আগের fetch abort করে।
  useEffect(() => {
    const controller = new AbortController();
    setEmployeeLoading(true);
    setEmployeeError("");
    setEmployees([]);
    new EmployeeFacilityService()
      .getAll(sectorId, "", "approved", "", "", 1, 500, false, {
        signal: controller.signal,
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        setEmployees([
          ...new Map(
            (data?.mergedData || [])
              .filter((row) => row.employeeId != null)
              .map((row) => [
                String(row.employeeId),
                {
                  value: String(row.employeeId),
                  label: row.employeeName || String(row.employeeId),
                },
              ])
          ).values(),
        ]);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setEmployeeError(errorText(cause));
      })
      .finally(() => {
        if (!controller.signal.aborted) setEmployeeLoading(false);
      });
    return () => controller.abort();
  }, [sectorId, retry]);
  return { sectors, employees, employeeLoading, sectorError, employeeError };
}
