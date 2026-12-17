import { useMemo } from "react";
import Icon from "@/components/ui/Icon";
import { value, dateLabel } from "../../attendanceFields";
import {
  employeeLabel,
  paidLeave,
  availableLeave,
  incrementSalary,
  leaveAmount,
  money,
} from "../../totalSummaryFields";

// Permission ও salary option অনুযায়ী summary table-এর column-গুলো তৈরি করে।
export default function useAttendanceSummaryColumns({
  salaryType,
  onView,
}) {
  return useMemo(
    () => [
      {
        name: "Employee",
        width: "220px",
        minWidth: "220px",
        sortable: true,
        selector: employeeLabel,
        cell: (row) => (
          <div className="employee-cell">
            <strong>{employeeLabel(row)}</strong>
          </div>
        ),
      },
      {
        name: "Team & Role",
        width: "300px",
        minWidth: "300px",
        sortable: true,
        selector: (row) => row.runningSectorName,
        cell: (row) => (
          <div className="employee-cell">
            <strong>{value(row.runningSectorName)}</strong>
            <small>{value(row.runningDepartmentName)}</small>
            <small>
              {value(row.runningDesignationName)} ·{" "}
              {value(row.runningFacilityType)}
            </small>
          </div>
        ),
      },
      {
        name: "Joining date",
        width: "150px",
        minWidth: "150px",
        sortable: true,
        selector: (row) => row.joiningDate,
        cell: (row) => dateLabel(row.joiningDate),
      },
      ...[
        ["Present", (row) => row.totalPresent ?? 0],
        ["Absent", (row) => row.totalAbsent ?? 0],
        ["Holiday", (row) => row.totalHolidays ?? 0],
        ["Holiday duty", (row) => row.holidayDutyPresent ?? 0],
        ["Extra duty leave", (row) => row.extraDutyLeave ?? 0],
        ["Paid leave", paidLeave],
        ["Unpaid leave", (row) => row.totalUnpaidLeaves ?? 0],
        ["Earned leave", (row) => row.totalEarnedLeave ?? 0],
        ["Expended leave", paidLeave],
        ["Absent deduction", (row) => row.absentDeductionLeave ?? 0],
        ["Available leave", availableLeave],
      ].map(([name, get]) => ({
        total: true,
        name: (
          <span title={name}>
            {{
              Present: "Present",
              Absent: "Absent",
              Holiday: "Holiday",
              "Holiday duty": "HD",
              "Extra duty leave": "EDL",
              "Paid leave": "PL",
              "Unpaid leave": "UL",
              "Earned leave": "EL",
              "Expended leave": "Exp. L",
              "Absent deduction": "AD",
              "Available leave": "AL",
            }[name]}
          </span>
        ),
        width: ["Present", "Absent", "Holiday", "Paid leave"].includes(name)
          ? "80px"
          : "60px",
        minWidth: ["Present", "Absent", "Holiday", "Paid leave"].includes(name)
          ? "80px"
          : "60px",
        sortable: true,
        selector: (row) => Number(get(row)) || 0,
        cell: (row) =>
          name === "Extra duty leave" &&
          Number(row.extraDutyLeave) > 0 &&
          row.extraDutyDates?.length ? (
            <button
              type="button"
              className="total-duty-link total-summary-number"
              aria-label={`View extra duty dates for ${employeeLabel(row)}`}
              onClick={() => onView(row)}
            >
              {get(row)}
              <Icon icon="heroicons:calendar-days" />
            </button>
          ) : (
            <span
              className={`total-summary-number ${name === "Available leave" ? "total-available" : ""}`}
            >
              {get(row)}
            </span>
          ),
      })),
      ...(salaryType
        ? [
            {
              total: {
                Salary: (row) => incrementSalary(row, salaryType),
                Amount: (row) => leaveAmount(row, salaryType),
              },
              name: "Increment & Amount",
              minWidth: "190px",
              cell: (row) => (
                <div className="employee-cell">
                  <strong>
                    {money(incrementSalary(row, salaryType))} Salary
                  </strong>
                  <small>
                    {money(leaveAmount(row, salaryType))} Leave amount
                  </small>
                </div>
              ),
            },
          ]
        : []),
    ],
    [salaryType, onView]
  );
}
