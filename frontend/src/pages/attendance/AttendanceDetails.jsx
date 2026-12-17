import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import AttendanceService from "@/services/AttendanceService";
import LeaveTypeService from "@/services/LeaveTypeService";
import { fetchSectorAttendance } from "@/services/integration/SectorAttendanceIntegrationService";
import {
  value,
  dateLabel,
  sectorName,
  shiftName,
  employeePdfColumns,
} from "./attendanceFields";
import { findZkPunch, indexZkEmployees } from "./attendanceWriteMerge";
import { PunchMeta, PunchSourceChips } from "./PunchDetails";
import AttendanceDetailsContent from "./AttendanceDetails/components/AttendanceDetailsContent";
import "../employees/css/Employees.css";
import "@/components/ui/BackButton.css";
import "./css/Attendance.css";
function View({ id, initialPrint }) {
  const reduced = useReducedMotion();
  const [row, setRow] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0),
    [leaveTypes, setLeaveTypes] = useState({}),
    [leaveError, setLeaveError] = useState(""),
    [leaveRetry, setLeaveRetry] = useState(0),
    [print, setPrint] = useState(initialPrint);
  const [zkIndex, setZkIndex] = useState(null),
    [zkError, setZkError] = useState(""),
    [zkRetry, setZkRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new AttendanceService()
      .getOne(id)
      .then((data) => {
        if (!data?.id) throw Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active)
          setError("Unable to load attendance details. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, retry]);
  useEffect(() => {
    let active = true;
    new LeaveTypeService()
      .getAll()
      .then((rows) => {
        if (active) {
          setLeaveTypes(
            Object.fromEntries((rows || []).map((row) => [row.id, row.lName]))
          );
          setLeaveError("");
        }
      })
      .catch(() => {
        if (active) setLeaveError("Unable to load leave names.");
      });
    return () => {
      active = false;
    };
  }, [leaveRetry]);
  useEffect(() => {
    if (!row) return;
    let active = true;
    const sectorId = String(row.sector?.id ?? row.sectorId ?? ""),
      date = String(row.date || "").slice(0, 10);
    if (!sectorId || !date) {
      setZkIndex(null);
      setZkError("");
      return;
    }
    setZkError("");
    fetchSectorAttendance(sectorId, date)
      .then((result) => {
        if (active) setZkIndex(indexZkEmployees(result?.employees || [], date));
      })
      .catch(() => {
        if (active) {
          setZkIndex(null);
          setZkError("Device and location could not be loaded from ZKTeco.");
        }
      });
    return () => {
      active = false;
    };
  }, [row, zkRetry]);
  const pdf = useMemo(() => employeePdfColumns(leaveTypes), [leaveTypes]);
  const columns = useMemo(
    () => [
      {
        name: "Employee",
        minWidth: "210px",
        sortable: true,
        selector: (row) => row.empName,
        cell: (row) => (
          <div className="attendance-write-employee">
            <strong>{value(row.empName)}</strong>
            <span className="attendance-write-meta">
              <span className="attendance-write-emp-id">
                {value(row.empId)}
              </span>
              <PunchSourceChips punch={row.zk} />
            </span>
          </div>
        ),
      },
      {
        name: "In time",
        minWidth: "200px",
        cell: (row) => (
          <div className="attendance-write-punch">
            <strong>{value(row.inTime)}</strong>
            <PunchMeta punch={row.zk} side="in" />
          </div>
        ),
      },
      {
        name: "Out time",
        minWidth: "200px",
        cell: (row) => (
          <div className="attendance-write-punch">
            <strong>{value(row.outTime)}</strong>
            <PunchMeta punch={row.zk} side="out" />
          </div>
        ),
      },
      {
        name: "Overtime (hours)",
        minWidth: "120px",
        selector: (row) => row.overTime,
        cell: (row) => <strong>{value(row.overTime)}</strong>,
      },
      {
        name: "Attendance",
        minWidth: "150px",
        cell: (row) => (
          <div className="attendance-counts">
            <span data-type={String(row.attendanceType).toLowerCase()}>
              {value(row.attendanceType)}
            </span>
          </div>
        ),
      },
      {
        name: "Leave type",
        minWidth: "150px",
        selector: (row) => leaveTypes[row.leaveTypeId],
        cell: (row) => (
          <span>{value(leaveTypes[row.leaveTypeId] ?? row.leaveTypeId)}</span>
        ),
      },
      {
        name: "Meditation",
        minWidth: "150px",
        selector: (row) => row.meditation,
        cell: (row) => <span>{value(row.meditation)}</span>,
      },
    ],
    [leaveTypes]
  );
  const employees = useMemo(
    () =>
      (row?.attendance || []).map((item, index) => {
        const zk = findZkPunch(item, zkIndex);
        return {
          ...item,
          id: item.id ?? index + 1,
          zk,
          inTime: item.inTime || zk?.inTime || "",
          outTime: item.outTime || zk?.outTime || "",
        };
      }),
    [row, zkIndex]
  );
  // Fetched data এবং retry state-গুলো আলাদা presentation component-এ পাঠায়।
  return (
    <AttendanceDetailsContent
      id={id}
      row={row}
      loading={loading}
      error={error}
      onRetry={() => setRetry((current) => current + 1)}
      leaveError={leaveError}
      onRetryLeave={() => setLeaveRetry((current) => current + 1)}
      zkError={zkError}
      onRetryZk={() => setZkRetry((current) => current + 1)}
      print={print}
      onTogglePrint={() => setPrint((current) => !current)}
      pdf={pdf}
      employees={employees}
      columns={columns}
      reduced={reduced}
    />
  );
}
export default function AttendanceDetails({ initialPrint = false }) {
  const { id } = useParams();
  return <View key={id} id={id} initialPrint={initialPrint} />;
}
