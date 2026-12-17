import { useEffect, useState } from "react";
import SectorService, { sectorLabel } from "@/services/SectorService";
import EmployeeFacilityService from "@/services/EmployeeFacilityService";
import LeaveTypeService from "@/services/LeaveTypeService";
import { getErrorMessage } from "@/lib/errorEnvelope";

/**
 * Filter choices for the attendance history page: sectors, the sector-scoped approved employee
 * list, and the leave types. Employees reload whenever the chosen sector changes.
 */
export default function useAttendanceHistoryOptions(sectorId, retry) {
  const [sectors, setSectors] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [employeeLoading, setEmployeeLoading] = useState(false);
  const [optionsError, setOptionsError] = useState("");

  useEffect(() => {
    let active = true;
    new SectorService()
      .getSecList()
      .then((data) => {
        if (!active) return;
        setSectors(
          (data || []).map((row) => ({
            value: String(row.id),
            label: sectorLabel(row),
          }))
        );
      })
      .catch((cause) => {
        if (active) setOptionsError(getErrorMessage(cause));
      });

    new LeaveTypeService()
      .getAll()
      .then((data) => {
        if (!active) return;
        setLeaveTypes(
          (data || []).map((row) => ({
            value: String(row.id),
            label: row.lName || row.leaveName || `Leave type ${row.id}`,
          }))
        );
      })
      .catch(() => {
        if (active) setLeaveTypes([]);
      });

    return () => {
      active = false;
    };
  }, [retry]);

  useEffect(() => {
    const controller = new AbortController();
    setEmployeeLoading(true);
    setOptionsError("");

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
                  label: row.emp_id
                    ? `${row.employeeName || row.employeeId} (${row.emp_id})`
                    : row.employeeName || String(row.employeeId),
                },
              ])
          ).values(),
        ]);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setOptionsError(getErrorMessage(cause));
      })
      .finally(() => {
        if (!controller.signal.aborted) setEmployeeLoading(false);
      });

    return () => controller.abort();
  }, [sectorId, retry]);

  return { sectors, employees, leaveTypes, employeeLoading, optionsError };
}
