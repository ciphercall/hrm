import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useReducedMotion } from "framer-motion";
import Swal from "sweetalert2";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import createAppAlert from "@/components/ui/createAppAlert";
import AuthorizationService from "@/services/AuthorizationService";
import AttendanceService from "@/services/AttendanceService";
import SectorService, { sectorLabel } from '@/services/SectorService';
import EmployeeFacilityService from "@/services/EmployeeFacilityService";
import permissions from "@/constant/permissions";
import { dateLabel, value } from "../attendanceFields";
import { attendanceKey } from "../employeeCountFields";
import { getErrorMessage } from "@/lib/errorEnvelope";
import {
  defaults,
  options,
  hasLeave,
  normalizeRows,
  changed,
  updatePayload,
  totals,
  pdfColumns,
} from "../attendanceTrackFields";

// page data, permission, selection, update workflow এবং report state একত্র করে।
export default function useEmployeeAttendanceTrack() {
  const { user } = useSelector((state) => state.auth);
  const can = (permission) =>
    new AuthorizationService(user || null).canRender(
      [permission],
      user?.permissions || []
    );
  const canUpdate = can(permissions.attendance.individualUpdate);
  const canPrint = can(permissions.attendance.print);
  const [filters, setFilters] = useState(defaults);
  const [query, setQuery] = useState(null);
  const [report, setReport] = useState({
    rows: [],
    filters: null,
    key: "initial",
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [print, setPrint] = useState(false);
  const [choices, setChoices] = useState({ sectors: [], employees: [] });
  const [choiceLoading, setChoiceLoading] = useState(true);
  const [choiceError, setChoiceError] = useState("");
  const [choiceRetry, setChoiceRetry] = useState(0);
  const running = useRef(false);
  const reduced = useReducedMotion();
  const pending = useMemo(() => report.rows.filter(changed), [report.rows]);

  // sector ও employee options আনে; employee list-এ duplicate id বাদ দেয়।
  useEffect(() => {
    let active = true;
    setChoiceLoading(true);
    Promise.allSettled([
      new SectorService().getSecList(),
      new EmployeeFacilityService().getLeaveEmpList(),
    ])
      .then((results) => {
        if (!active) return;
        setChoices((current) => ({
          ...current,
          ...(results[0].status === "fulfilled"
            ? {
                sectors: (results[0].value || []).map((row) => ({
                  value: String(row.id),
                  label: sectorLabel(row),
                })),
              }
            : {}),
          ...(results[1].status === "fulfilled"
            ? {
                employees: [
                  ...new Map(
                    (results[1].value || []).map((row) => [
                      String(row.employeeId),
                      {
                        value: String(row.employeeId),
                        label: [row.empId, row.employeeName]
                          .filter(Boolean)
                          .join(" · "),
                      },
                    ])
                  ).values(),
                ],
              }
            : {}),
        }));
        setChoiceError(
          results.some((result) => result.status === "rejected")
            ? "Some filter choices could not be loaded."
            : ""
        );
      })
      .finally(() => {
        if (active) setChoiceLoading(false);
      });
    return () => {
      active = false;
    };
  }, [choiceRetry]);

  // submitted filters দিয়ে matching attendance rows আনে; cleanup-এ request বাতিল করে।
  useEffect(() => {
    if (!query) return undefined;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    new AttendanceService()
      .getEmployeeTrack(query.sector, query.employee, query.start, query.end, {
        signal: controller.signal,
      })
      .then((rows) => {
        if (!controller.signal.aborted)
          setReport({
            rows: normalizeRows(rows),
            filters: { ...query },
            key: JSON.stringify(query),
          });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Unable to load attendance tracking. Displayed records have been kept."
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query]);

  // নতুন query বা reset-এর আগে unsaved row পরিবর্তন ফেলার confirmation চায়।
  async function discard() {
    if (!pending.length) return true;
    const result = await createAppAlert().fire({
      icon: "question",
      title: "Discard attendance changes?",
      text: `${pending.length} unsaved changes will be discarded.`,
      showCancelButton: true,
      confirmButtonText: "Discard changes",
      cancelButtonText: "Keep editing",
    });
    return result.isConfirmed;
  }

  // filter যাচাই করে confirmation পেলে report query শুরু করে।
  async function search() {
    if (saving || loading) return;
    if (!filters.sector || !filters.employee) {
      setError("Select a sector and employee before searching.");
      return;
    }
    if (!filters.start || !filters.end || filters.start > filters.end) {
      setError("Choose a valid From date and To date.");
      return;
    }
    if (await discard()) setQuery({ ...filters });
  }

  // filter reset-এর আগে unsaved changes নিশ্চিত করে report ও print state পরিষ্কার করে।
  async function reset() {
    if (saving || loading || !(await discard())) return;
    setFilters(defaults());
    setQuery(null);
    setReport({ rows: [], filters: null, key: "initial" });
    setError("");
    setPrint(false);
  }

  // বর্তমান report পুনরায় আনতে unsaved edit discard confirmation চায়।
  async function reload() {
    if (saving || loading || !(await discard())) return;
    setQuery((current) => (current ? { ...current } : null));
  }

  // permission, persisted row এবং leave balance যাচাই করে draft value বদলায়।
  function change(row, input) {
    if (
      !canUpdate ||
      loading ||
      saving ||
      row.attendanceId == null ||
      (input === "Leave" && !hasLeave(row))
    )
      return;
    setReport((current) => ({
      ...current,
      rows: current.rows.map((item) =>
        item.id === row.id ? { ...item, newVal: input } : item
      ),
    }));
  }

  // edited row validate করে confirmation dialog-এর মধ্যে update API চালায়।
  async function save() {
    if (!canUpdate || loading || running.current || !report.filters) return;
    const alert = createAppAlert();
    let payload;
    try {
      payload = updatePayload(report.filters.employee, report.rows);
    } catch (err) {
      setError(getErrorMessage(err, "The request failed. Please try again."));
      return;
    }
    running.current = true;
    setSaving(true);
    setError("");
    try {
      const employee =
        choices.employees.find((row) => row.value === report.filters.employee)
          ?.label || report.filters.employee;
      const preview = report.rows
        .filter(changed)
        .slice(0, 3)
        .map(
          (row) =>
            `${dateLabel(row.date)}: ${row.attType || "Not recorded"} → ${row.newVal}`
        )
        .join(" · ");
      const result = await alert.fire({
        icon: "question",
        title: "Confirm attendance update",
        text: `Update ${payload.payload.length} records for ${employee}? ${preview}${payload.payload.length > 3 ? " …" : ""}`,
        showCancelButton: true,
        confirmButtonText: "Yes, update attendance",
        cancelButtonText: "Cancel",
        showLoaderOnConfirm: true,
        allowOutsideClick: () => !Swal.isLoading(),
        allowEscapeKey: () => !Swal.isLoading(),
        preConfirm: async () => {
          try {
            return (
              (await new AttendanceService().updateIndividualAttendance(
                payload
              )) || true
            );
          } catch (err) {
            Swal.showValidationMessage(
              err?.response?.data?.message ||
                err.message ||
                "Unable to update attendance. Please retry."
            );
            return false;
          }
        },
      });
      if (result.isConfirmed) {
        setReport((current) => ({
          ...current,
          rows: current.rows.map((row) =>
            changed(row) ? { ...row, attType: row.newVal } : row
          ),
        }));
        setQuery((current) => (current ? { ...current } : null));
        await alert.fire({
          icon: "success",
          title: "Attendance updated",
          text: "The selected attendance changes have been saved.",
          confirmButtonText: "Done",
        });
      }
    } finally {
      running.current = false;
      setSaving(false);
    }
  }

  // permission অনুযায়ী edit column ও row-specific controls তৈরি করে।
  const columns = useMemo(
    () => [
      {
        name: "Attendance ID",
        width: "130px",
        minWidth: "130px",
        selector: (row) => row.attendanceId,
        cell: (row) => <span>{value(row.attendanceId)}</span>,
      },
      {
        name: "Date / Day",
        width: "180px",
        minWidth: "180px",
        sortable: true,
        selector: (row) => row.date,
        cell: (row) => <strong>{dateLabel(row.date)}</strong>,
      },
      {
        name: "Current attendance",
        width: "170px",
        minWidth: "170px",
        sortable: true,
        selector: (row) => row.attType,
        cell: (row) => (
          <div className="attendance-counts">
            <span data-type={attendanceKey(row.attType)}>
              {row.attType || "Not recorded"}
            </span>
          </div>
        ),
      },
      {
        name: "Leave available",
        width: "140px",
        minWidth: "140px",
        cell: (row) => <span>{hasLeave(row) ? "Yes" : "No"}</span>,
      },
      {
        name: "Proposed attendance",
        width: canUpdate ? "240px" : "160px",
        minWidth: canUpdate ? "240px" : "160px",
        cell: (row) =>
          canUpdate ? (
            <div className="track-update-cell">
              <SearchableNativeSelect
                aria-label={`Attendance for ${row.date}`}
                className="attendance-track-select"
                formatOptionLabel={(option) =>
                  option.value === "Leave" && option.isDisabled ? (
                    <span className="attendance-track-disabled-option">
                      <span>{option.label}</span>
                      <span aria-hidden="true">⊘</span>
                    </span>
                  ) : (
                    option.label
                  )
                }
                value={row.newVal}
                disabled={
                  loading ||
                  saving ||
                  row.attendanceId == null ||
                  row.attendanceId === ""
                }
                onChange={(event) => change(row, event.target.value)}
              >
                {options.map((type) => (
                  <option
                    key={type}
                    value={type}
                    disabled={type === "Leave" && !hasLeave(row)}
                  >
                    {type === "Leave" && !hasLeave(row)
                      ? "Leave (not selected)"
                      : type === "NULL"
                        ? "Not recorded (NULL)"
                        : type}
                  </option>
                ))}
              </SearchableNativeSelect>
              {changed(row) && <small>Unsaved change</small>}
              {row.attendanceId == null && <small>No editable record</small>}
            </div>
          ) : changed(row) ? (
            row.newVal
          ) : (
            "No change"
          ),
      },
    ],
    [canUpdate, loading, saving]
  );
  const count = useMemo(() => totals(report.rows), [report.rows]);

  // GlobalFilters-এর sector, employee ও date field-এর value map করে।
  const fields = [
    ["sector", "Sector", "select", choices.sectors],
    ["employee", "Employee", "select", choices.employees],
    ["start", "From date", "date"],
    ["end", "To date", "date"],
  ].map(([key, label, type, fieldOptions]) => ({
    key,
    label,
    type,
    options: fieldOptions,
    value: filters[key],
    placeholder: `Select ${label.toLowerCase()}`,
    disabled: saving,
    min: key === "end" ? filters.start : undefined,
    max: key === "start" ? filters.end : undefined,
    onChange: (input) =>
      setFilters((current) => ({ ...current, [key]: input })),
  }));

  // report rows থেকে CSV rows ও print summary তৈরি করে।
  const csv = useMemo(
    () =>
      report.rows.map((row) =>
        Object.fromEntries(
          pdfColumns.map((column) => [
            column.label,
            column.lines(row).join(" · "),
          ])
        )
      ),
    [report.rows]
  );
  const summarySections = useMemo(
    () => [
      {
        title: "Tracking period",
        columns: 4,
        compact: true,
        fields: [
          {
            label: "Employee",
            value:
              choices.employees.find(
                (row) => row.value === report.filters?.employee
              )?.label || "—",
          },
          {
            label: "Sector",
            value:
              choices.sectors.find(
                (row) => row.value === report.filters?.sector
              )?.label || "—",
          },
          { label: "From date", value: dateLabel(report.filters?.start) },
          { label: "To date", value: dateLabel(report.filters?.end) },
        ],
      },
      {
        title: "Current attendance totals",
        columns: 6,
        compact: true,
        labelFontSize: 6.5,
        valueFontSize: 7.5,
        fields: [
          { label: "Present", value: count.present },
          { label: "Absent", value: count.absent },
          { label: "Leave", value: count.leave },
          { label: "Holiday", value: count.holiday },
          { label: "Not recorded / Invalid", value: count.invalid },
          { label: "Unsaved changes", value: pending.length },
        ],
      },
    ],
    [report.filters, choices, count, pending.length]
  );

  return {
    canUpdate,
    canPrint,
    filters,
    setFilters,
    query,
    report,
    loading,
    saving,
    error,
    setError,
    print,
    setPrint,
    choices,
    choiceLoading,
    choiceError,
    setChoiceRetry,
    reduced,
    pending,
    search,
    reset,
    reload,
    save,
    columns,
    count,
    fields,
    csv,
    summarySections,
    pdfColumns,
  };
}
