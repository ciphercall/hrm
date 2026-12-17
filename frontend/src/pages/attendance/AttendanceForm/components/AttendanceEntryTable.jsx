import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import { attendanceTypes, value } from "../../attendanceFields";
import { outsideShiftWindow, shiftWindow } from "../../attendanceWriteMerge";
import { meditationOptions } from "../config/attendanceForm";
import { attendanceFormContent as content } from "../config/attendanceFormContent";
import { PunchMeta, PunchSourceChips } from "../../PunchDetails";
import AttendanceEntrySummary from "./AttendanceEntrySummary";

// Shift window beside the IN/OUT inputs; the warning never blocks saving.
function ShiftWindowHint({ window: shift, time }) {
  if (!shift) return null;
  const outside = outsideShiftWindow(time, shift);
  const grace = shift.graceMinutes
    ? ` (+${shift.graceMinutes} min grace)`
    : "";
  return (
    <span className="attendance-write-shift-window">
      <span className="attendance-write-window-range">
        Shift {shift.start}–{shift.end}
      </span>
      {outside && (
        <span
          className="attendance-write-window-warning"
          title={`Entered time is outside ${shift.start}–${shift.end}${grace}. You can still save.`}
        >
          Outside shift window
        </span>
      )}
    </span>
  );
}

/** Employee attendance row-গুলোকে editable table-এ render করে। */
export default function AttendanceEntryTable({
  rows,
  choices,
  loading,
  saving,
  readOnly,
  totals,
  hasRows,
  punches,
  onChangeRow,
  onApplyAll,
  onOpenRefresh,
}) {
  const columns = [
    {
      name: content.employeeColumn,
      minWidth: "210px",
      cell: (row) => (
        <div className="attendance-write-employee">
          <strong>{value(row.empName)}</strong>
          <span className="attendance-write-meta">
            <span className="attendance-write-emp-id">{value(row.empId)}</span>
            {row.isOnLeave && (
              <span className="attendance-write-badge leave">
                {content.onLeave}
              </span>
            )}
            <PunchSourceChips punch={row.zk} />
          </span>
        </div>
      ),
    },
    {
      name: content.inTime,
      minWidth: "190px",
      cell: (row) => (
        <div className="attendance-write-punch">
          <input
            className="attendance-write-time-locked"
            aria-label={content.inTimeFor(row.empName)}
            type="text"
            value={row.inTime ?? ""}
            placeholder="—"
            readOnly
            title="Device punch time — not editable here"
          />
          <ShiftWindowHint
            window={shiftWindow(row, choices?.shifts)}
            time={row.inTime}
          />
          <PunchMeta punch={row.zk} side="in" />
        </div>
      ),
    },
    {
      name: content.outTime,
      minWidth: "190px",
      cell: (row) => (
        <div className="attendance-write-punch">
          <input
            className="attendance-write-time-locked"
            aria-label={content.outTimeFor(row.empName)}
            type="text"
            value={row.outTime ?? ""}
            placeholder="—"
            readOnly
            title="Device punch time — not editable here"
          />
          <ShiftWindowHint
            window={shiftWindow(row, choices?.shifts)}
            time={row.outTime}
          />
          <PunchMeta punch={row.zk} side="out" />
        </div>
      ),
    },
    {
      name: content.overtime,
      minWidth: "110px",
      cell: (row) => (
        <input
          className="attendance-write-number"
          aria-label={content.overtimeFor(row.empName)}
          type="number"
          min={0}
          step={0.25}
          value={row.overTime ?? ""}
          disabled={saving || readOnly}
          onChange={(event) =>
            onChangeRow(row._index, "overTime", event.target.value)
          }
        />
      ),
    },
    {
      name: content.attendance,
      minWidth: "160px",
      cell: (row) => (
        <select
          className="attendance-write-select"
          data-attendance={String(row.attendanceType || "").toLowerCase()}
          aria-label={content.attendanceFor(row.empName)}
          value={row.attendanceType || ""}
          disabled={saving || readOnly}
          onChange={(event) =>
            onChangeRow(row._index, "attendanceType", event.target.value)
          }
        >
          <option value="">{content.chooseAttendance}</option>
          {attendanceTypes.map((type) => (
            <option key={type} value={type} disabled={type === "Leave"}>
              {type}
            </option>
          ))}
        </select>
      ),
    },
    {
      name: content.leaveType,
      minWidth: "150px",
      cell: (row) => (
        <select
          className="attendance-write-select"
          aria-label={content.leaveTypeFor(row.empName)}
          value={row.leaveTypeId ?? ""}
          disabled={saving || readOnly}
          onChange={(event) =>
            onChangeRow(row._index, "leaveTypeId", event.target.value)
          }
        >
          <option value="">{content.noLeaveType}</option>
          {choices.leaves.map((leave) => (
            <option key={leave.id} value={leave.id}>
              {leave.lName}
            </option>
          ))}
          {row.leaveTypeId &&
            !choices.leaves.some(
              (leave) => String(leave.id) === String(row.leaveTypeId)
            ) && <option value={row.leaveTypeId}>{row.leaveTypeId}</option>}
        </select>
      ),
    },
    {
      name: content.meditation,
      minWidth: "150px",
      cell: (row) => (
        <select
          className="attendance-write-select"
          aria-label={content.meditationFor(row.empName)}
          value={row.meditation ?? ""}
          disabled={saving || readOnly}
          onChange={(event) =>
            onChangeRow(row._index, "meditation", event.target.value)
          }
        >
          <option value="">{content.notSet}</option>
          {meditationOptions.map((type) => (
            <option key={type}>{type}</option>
          ))}
          {row.meditation != null &&
            row.meditation !== "" &&
            !meditationOptions.includes(row.meditation) && (
              <option value={row.meditation}>{value(row.meditation)}</option>
            )}
        </select>
      ),
    },
  ];

  return (
    <GlobalTable
      title={content.employeeAttendance}
      columns={columns}
      data={rows}
      loading={loading}
      rowsPerPage={50}
      pagination={false}
      getRowLabel={(row) => row.empName}
      emptyMessage={content.chooseTeamEmpty}
      summary={
        <AttendanceEntrySummary
          rows={rows}
          totals={totals}
          punches={punches}
          hasRows={hasRows}
          loading={loading}
          saving={saving}
          readOnly={readOnly}
          onApplyAll={onApplyAll}
          onOpenRefresh={onOpenRefresh}
        />
      }
    />
  );
}
