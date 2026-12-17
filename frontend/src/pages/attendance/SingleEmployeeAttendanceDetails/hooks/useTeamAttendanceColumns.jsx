import { useMemo } from "react";
import TableActionMenu from "@/components/ui/TableActionMenu";
import {
  text,
  dateLabel,
  minutes,
  checkInBreakdownEntries,
} from "../../teamAttendanceFields";

// Employee attendance result table-এর column ও row action তৈরি করে।
export default function useTeamAttendanceColumns({ reduced, onSelect }) {
  return useMemo(
    () => [
      {
        name: "Employee",
        sortable: true,
        selector: (row) => row.employeeName,
        cell: (row) => (
          <div className="employee-cell">
            <strong>{text(row.employeeName)}</strong>
            <small>
              ID {text(row.employeeId)} · {text(row.designationName)}
            </small>
            <small>Joined {dateLabel(row.joiningDate)}</small>
          </div>
        ),
      },
      {
        name: "Working days",
        total: { "": "summary.totalWorkingDays" },
        cell: (row) => <strong>{row.summary?.totalWorkingDays ?? 0}</strong>,
      },
      {
        name: "Check-in Breakdown",
        total: {
          "ZK/Hikvision": "summary.zktecoHikvisionCheckInCount",
          Mobile: "summary.mobileCheckInCount",
          "Out-sector": "summary.outSectorCheckInCount",
          Incomplete: "summary.incompleteAttendanceCount",
        },
        cell: (row) => (
          <div className="team-checkin-breakdown">
            {checkInBreakdownEntries(row).map((entry) => (
              <span key={entry.key} data-type={entry.type}>
                {entry.label} <strong>{entry.count}</strong>
              </span>
            ))}
          </div>
        ),
      },
      {
        name: "Working time",
        total: { "": "summary.totalWorkingMinutes" },
        totalFormat: minutes,
        cell: (row) => (
          <strong>{minutes(row.summary?.totalWorkingMinutes)}</strong>
        ),
      },
      {
        name: "Late count",
        total: { "": "summary.lateCount" },
        cell: (row) => (
          <strong
            className={
              (row.summary?.lateCount ?? 0) > 0 ? "team-late-number" : ""
            }
          >
            {row.summary?.lateCount ?? 0}
          </strong>
        ),
      },
      {
        name: "Attendance",
        total: {
          Present: "summary.presentCount",
          Absent: "summary.absentCount",
          Leave: "summary.leaveCount",
          Holiday: "summary.holidayCount",
        },
        cell: (row) => (
          <div className="team-attendance-counts">
            {[
              ["presentCount", "Present"],
              ["absentCount", "Absent"],
              ["leaveCount", "Leave"],
              ["holidayCount", "Holiday"],
            ].map(([key, label]) => (
              <span key={key} data-type={label.toLowerCase()}>
                {label} <strong>{row.summary?.[key] ?? 0}</strong>
              </span>
            ))}
          </div>
        ),
      },
      {
        name: "Actions",
        width: "104px",
        cell: (row) => (
          <TableActionMenu
            label={`Actions for ${text(row.employeeName)}`}
            items={[
              {
                label: "View",
                icon: "heroicons:eye",
                onClick: () => {
                  onSelect(row);
                  window.scrollTo({
                    top: 0,
                    behavior: reduced ? "instant" : "smooth",
                  });
                },
              },
            ]}
          />
        ),
      },
    ],
    [reduced, onSelect]
  );
}
