import dayjs from "dayjs";

export const MAX_RANGE_DAYS = 400;
export const MAX_EMPLOYEES = 500;

export const SECTIONS = [
  { key: "punches", label: "Check-ins & check-outs", hint: "With captured locations" },
  { key: "manualEdits", label: "Manual edits", hint: "Admin corrections" },
  { key: "leaves", label: "Leaves", hint: "Leave records" },
  { key: "absences", label: "Absences", hint: "Absent & no-record days" },
];

export const SECTION_KEYS = SECTIONS.map((section) => section.key);

const ALL_SECTIONS = {
  punches: true,
  manualEdits: true,
  leaves: true,
  absences: true,
};

export const defaults = () => ({
  sectorId: "",
  employeeIds: [],
  dateFrom: dayjs().subtract(1, "month").format("YYYY-MM-DD"),
  dateTo: dayjs().format("YYYY-MM-DD"),
  officeStart: "09:00",
  toleranceMinutes: "15",
  sections: { ...ALL_SECTIONS },
  punchSource: "",
  editKind: "all",
  editStatus: "",
  leaveTypeId: "",
  leaveStatus: "",
  absenceMode: "with_gaps",
});

export function validateFilters(form) {
  if (
    !form.dateFrom ||
    !form.dateTo ||
    !dayjs(form.dateFrom).isValid() ||
    !dayjs(form.dateTo).isValid()
  ) {
    return "Choose valid From and To dates.";
  }

  if (form.dateTo < form.dateFrom) {
    return "To date must be on or after From date.";
  }

  const span = dayjs(form.dateTo).diff(dayjs(form.dateFrom), "day");
  if (span > MAX_RANGE_DAYS) {
    return `Date range cannot exceed ${MAX_RANGE_DAYS} days.`;
  }

  if (!form.sectorId && (form.employeeIds || []).length === 0) {
    return "Select a sector or at least one employee.";
  }

  if ((form.employeeIds || []).length > MAX_EMPLOYEES) {
    return `Select at most ${MAX_EMPLOYEES} employees.`;
  }

  if (SECTION_KEYS.every((key) => !form.sections?.[key])) {
    return "Turn on at least one data section.";
  }

  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(form.officeStart)) {
    return "Use a valid office start time in HH:mm format.";
  }

  const tolerance = Number(form.toleranceMinutes);
  if (
    form.toleranceMinutes === "" ||
    !Number.isInteger(tolerance) ||
    tolerance < 0 ||
    tolerance > 720
  ) {
    return "Tolerance must be a whole number from 0 to 720 minutes.";
  }

  return "";
}

export const requestParams = (form, page = 1, perPage = 100) => ({
  start_date: form.dateFrom,
  end_date: form.dateTo,
  sector_id: form.sectorId || null,
  employee_ids: (form.employeeIds || []).length
    ? form.employeeIds.map((id) => Number(id))
    : undefined,
  absence_mode: form.absenceMode,
  punch_source: form.punchSource || undefined,
  edit_kind: form.editKind || "all",
  edit_status: form.editStatus || undefined,
  leave_type_id: form.leaveTypeId || undefined,
  leave_status: form.leaveStatus || undefined,
  office_start: form.officeStart,
  tolerance_minutes: Number(form.toleranceMinutes),
  page,
  per_page: perPage,
});

export const csvRows = (report) => {
  if (!report) return [];

  const employees = report.employees || [];

  return employees.flatMap((employee) =>
    (employee.dailyRows || []).map((row) => ({
      Employee: employee.employeeName,
      "Employee ID": employee.empId ?? employee.employeeId,
      Date: row.date,
      In: row.inTime || "",
      Out: row.outTime || "",
      "Work minutes": row.workMinutes ?? 0,
      "Late minutes": row.lateMinutes ?? 0,
      Attendance: row.attendanceType || "",
      Source: row.source || "",
      Address: row.address || "",
      Latitude: row.lat ?? "",
      Longitude: row.lng ?? "",
    }))
  );
};
