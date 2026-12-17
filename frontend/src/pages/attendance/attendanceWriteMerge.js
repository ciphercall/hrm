// Pure merge helpers for the attendance-write page: combine the HRM employee
// list, any saved attendance batch and the ZKTeco punch payload into grid rows.

const text = (input) => (input == null ? "" : String(input).trim());

// Every attendance day in this system is a Dhaka wall-clock date. Values with a
// zone marker (`...Z`, `...+06:00`) must be converted before the date is read:
// slicing the raw string put an 18:30Z punch on the wrong day, which is how a
// real check-in ended up in a bucket the grid never looked at.
const HAS_ZONE = /(?:Z|[+-]\d{2}:?\d{2})$/i;
const ATTENDANCE_TZ = "Asia/Dhaka";

function dhakaParts(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: ATTENDANCE_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const pick = (type) => parts.find((part) => part.type === type)?.value || "";
  const hour = pick("hour") === "24" ? "00" : pick("hour");

  return {
    date: `${pick("year")}-${pick("month")}-${pick("day")}`,
    time: `${hour}:${pick("minute")}`,
  };
}

export function dayKey(input) {
  const raw = text(input);
  if (!raw) return "";
  if (!HAS_ZONE.test(raw)) return raw.replace("T", " ").slice(0, 10);

  const parts = dhakaParts(raw);
  return parts ? parts.date : raw.replace("T", " ").slice(0, 10);
}

// Saved rows store meditation as boolean false when the cell was left empty.
export function meditationValue(input) {
  const raw = text(input);
  return raw.toLowerCase() === "false" ? "" : raw;
}

export function punchTime(value) {
  const raw = text(value);
  if (!raw) return "";

  if (HAS_ZONE.test(raw)) {
    const parts = dhakaParts(raw);
    if (parts) return parts.time;
  }

  const match = raw.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/);
  return match ? match[2] : "";
}

export function formatCoords(lat, lng) {
  const format = (value) => {
    if (value == null || value === "") return "";
    const number = Number(value);
    return Number.isFinite(number) ? String(Number(number.toFixed(6))) : "";
  };
  const latitude = format(lat);
  const longitude = format(lng);
  if (!latitude && !longitude) return "";
  return [latitude, longitude].filter(Boolean).join(", ");
}

const toNumber = (value) => {
  if (value == null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const firstNumber = (...values) => {
  for (const value of values) {
    const number = toNumber(value);
    if (number !== null) return number;
  }
  return null;
};

const isTrue = (input) =>
  input === true || input === 1 || text(input).toLowerCase() === "true";

// Integrity markers are reported by the backend; lateness is never recomputed
// here. snake_case and camelCase payloads are both accepted.
export function punchMarkers(entry) {
  if (!entry)
    return {
      lateMinutes: null,
      outsideWindow: false,
      timeSource: null,
      gpsAccuracyMeters: null,
      integrityFlags: null,
    };
  const flags = entry.integrityFlags ?? entry.integrity_flags;
  return {
    lateMinutes: firstNumber(entry.lateMinutes, entry.late_minutes),
    outsideWindow: isTrue(entry.outsideWindow ?? entry.outside_window),
    timeSource: text(entry.timeSource ?? entry.time_source) || null,
    gpsAccuracyMeters: firstNumber(
      entry.gpsAccuracyMeters,
      entry.gps_accuracy_meters
    ),
    integrityFlags:
      flags && typeof flags === "object" && Object.keys(flags).length
        ? { ...flags }
        : null,
  };
}

// Integrity flag names for tooltips/popovers: [{ key, label, value }].
export function integrityFlagEntries(flags) {
  if (!flags || typeof flags !== "object") return [];
  return Object.entries(flags).map(([key, value]) => ({
    key,
    label: text(key)
      .replace(/[_-]+/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase()),
    value: value == null ? "" : String(value),
  }));
}

const clockText = (input) => {
  const match = text(input).match(/(\d{1,2}):(\d{2})/);
  return match ? `${match[1].padStart(2, "0")}:${match[2]}` : "";
};

const minutesOf = (input) => {
  const match = clockText(input).match(/^(\d{2}):(\d{2})$/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
};

// Shift window from the row's shift, the row itself or the loaded shift list;
// rows without a usable start/end render nothing.
export function shiftWindow(row, shifts = []) {
  const shiftId = row?.shiftId ?? row?.shift?.id;
  const sources = [
    row?.shift,
    row,
    (shifts || []).find((item) => String(item?.id) === String(shiftId)),
  ];
  for (const source of sources) {
    if (!source) continue;
    const start = clockText(source.startTime ?? source.start_time);
    const end = clockText(source.endTime ?? source.end_time);
    if (!start || !end) continue;
    return {
      start,
      end,
      graceMinutes:
        firstNumber(
          source.graceMinutes,
          source.grace_minutes,
          source.lateGraceMinutes,
          source.late_grace_minutes
        ) ?? 0,
    };
  }
  return null;
}

// True when the entered time falls outside start/end widened by the grace; an
// unknown window or time never warns.
export function outsideShiftWindow(time, window) {
  const entered = minutesOf(time);
  const start = minutesOf(window?.start);
  const end = minutesOf(window?.end);
  if (entered === null || start === null || end === null) return false;
  const grace = Math.abs(Number(window?.graceMinutes) || 0);
  // Overnight shifts (end before start) close on the following day.
  const overnight = end <= start;
  const close = overnight ? end + 24 * 60 : end;
  const minute = overnight && entered < start ? entered + 24 * 60 : entered;
  return minute < start - grace || minute > close + grace;
}

export function punchLocation(punch) {
  if (!punch) return null;
  const address = text(punch.address);
  const coords = formatCoords(punch.lat, punch.lng);
  const lat = toNumber(punch.lat);
  const lng = toNumber(punch.lng);
  if (!address && !coords) return null;
  return { address, coords, lat, lng };
}

// Meditation mirrors attendance (Present/Absent) unless explicitly set otherwise.
export function meditationMirror(attendanceType) {
  return attendanceType === "Present"
    ? "Present"
    : attendanceType === "Absent"
      ? "Absent"
      : "";
}

// Attendance change: mirror meditation from the new type while the current
// value is empty or still mirrors the previous type — explicit choices
// (e.g. 'Authorized Absence') are kept.
export function withMeditationMirror(row, attendanceType) {
  const mirror = meditationMirror(attendanceType);
  if (!mirror) return { ...row, attendanceType };
  const previousMirror = meditationMirror(row.attendanceType);
  const isDefault =
    !row.meditation || (previousMirror && row.meditation === previousMirror);
  return isDefault
    ? { ...row, attendanceType, meditation: mirror }
    : { ...row, attendanceType };
}

export function punchDevice(entry) {
  if (!entry) return "";
  const parts = [text(entry.device_type), text(entry.device_identifier)].filter(
    Boolean
  );
  return parts.join(" · ") || text(entry.request_type_label);
}

const DEVICE_TYPE_LABELS = {
  zkteco: "ZKTeco",
  android: "Android",
  mixed: "ZKTeco + Android",
};

// Biometric method used for a punch; unrelated to the device type.
export const BIOMETRIC_METHOD_LABELS = {
  face: "Face",
  fingerprint: "Fingerprint",
};

// First recognised biometric method across the in/out request snapshots.
const biometricMethod = (entry) =>
  [
    entry?.requested_in_biometric_method,
    entry?.requestedInBiometricMethod,
    entry?.requested_out_biometric_method,
    entry?.requestedOutBiometricMethod,
  ]
    .map((value) => text(value).toLowerCase())
    .find((value) => BIOMETRIC_METHOD_LABELS[value]) || "";

// Which source (ZKTeco machine vs Android app) recorded the day's punches.
// device_type is authoritative and 'mixed' means both were used; legacy rows
// without it fall back to the request type.
function deviceSources(device, request) {
  if (device === "mixed") return { zkteco: true, android: true };
  if (device === "zkteco") return { zkteco: true, android: false };
  if (device === "android") return { zkteco: false, android: true };
  if (request === "zkteco_daily_span") return { zkteco: true, android: false };
  if (["self_punch", "manual_attendance", "punch_correction"].includes(request))
    return { zkteco: false, android: true };
  return { zkteco: false, android: false };
}

// The biometric method (face / fingerprint) is reported next to the device
// type; the device registry itself only knows zkteco and android.
export function punchSources(entry) {
  return {
    ...deviceSources(
      text(entry?.device_type).toLowerCase(),
      text(entry?.request_type).toLowerCase()
    ),
    biometricMethod: biometricMethod(entry),
  };
}

// Friendly device line: 'ZKTeco · VGU625…' / 'Android · …', both on a mixed day.
export function punchDeviceLabel(entry) {
  const label = DEVICE_TYPE_LABELS[text(entry?.device_type).toLowerCase()];
  if (!label) return punchDevice(entry);
  return [label, text(entry?.device_identifier)].filter(Boolean).join(" · ");
}

export function punchForDate(entry, date) {
  if (!entry || (!entry.check_in && !entry.check_out)) return null;
  return {
    hasPunch: Boolean(entry.check_in || entry.check_out),
    requestTypeLabel: text(entry.request_type_label),
    device: punchDevice(entry),
    deviceLabel: punchDeviceLabel(entry),
    sources: punchSources(entry),
    inTime: punchTime(entry.check_in?.time),
    outTime: punchTime(entry.check_out?.time),
    inLocation: punchLocation(entry.check_in),
    outLocation: punchLocation(entry.check_out),
    ...punchMarkers(entry),
  };
}

export function indexZkEmployees(zkEmployees = [], date) {
  const byEmployeeId = new Map();
  const byEmpId = new Map();

  (zkEmployees || []).forEach((employee) => {
    const entry = (employee?.attendance || []).find(
      (row) => dayKey(row?.date) === dayKey(date)
    );
    const punch = punchForDate(entry, date);
    if (!punch) return;

    const employeeIdKey = text(employee?.employee_id);
    const empIdKey = text(employee?.emp_id).toLowerCase();
    if (employeeIdKey) byEmployeeId.set(employeeIdKey, punch);
    if (empIdKey) byEmpId.set(empIdKey, punch);
  });

  return { byEmployeeId, byEmpId };
}

export function findZkPunch(employee, index) {
  if (!employee || !index) return null;
  const employeeIdKey = text(employee.employeeId);
  const empIdKey = text(employee.empId).toLowerCase();
  return (
    (employeeIdKey && index.byEmployeeId.get(employeeIdKey)) ||
    (empIdKey && index.byEmpId.get(empIdKey)) ||
    null
  );
}

export function mergeWriteRows({
  employees = [],
  storedRows = [],
  zkEmployees = null,
  date,
  isHoliday = false,
} = {}) {
  const storedByEmployeeId = new Map();
  const storedByEmpId = new Map();

  (storedRows || []).forEach((row) => {
    const employeeIdKey = text(row?.employeeId);
    const empIdKey = text(row?.empId).toLowerCase();
    if (employeeIdKey && !storedByEmployeeId.has(employeeIdKey))
      storedByEmployeeId.set(employeeIdKey, row);
    if (empIdKey && !storedByEmpId.has(empIdKey))
      storedByEmpId.set(empIdKey, row);
  });

  const zkIndex = zkEmployees ? indexZkEmployees(zkEmployees, date) : null;

  return (employees || []).map((employee) => {
    const stored =
      (text(employee.employeeId) &&
        storedByEmployeeId.get(text(employee.employeeId))) ||
      storedByEmpId.get(text(employee.empId).toLowerCase()) ||
      null;
    const zk = findZkPunch(employee, zkIndex);
    const storedType = text(stored?.attendanceType);

    // Saved values always win; otherwise a ZKTeco punch means present, then the
    // holiday/leave derivation, then the no-punch default (present).
    const attendanceType =
      storedType ||
      (zk?.hasPunch
        ? "Present"
        : isHoliday
          ? "Holiday"
          : employee.isOnLeave
            ? "Leave"
          : "Present");

    return {
      empId: employee.empId,
      employeeId: employee.employeeId,
      empName: employee.empName,
      sectorId: employee.sectorId,
      shiftId: employee.shiftId,
      isOnLeave: Boolean(employee.isOnLeave),
      inTime: text(stored?.inTime) || zk?.inTime || "",
      outTime: text(stored?.outTime) || zk?.outTime || "",
      overTime: text(stored?.overTime),
      meditation:
        meditationValue(stored?.meditation) || meditationMirror(attendanceType),
      leaveTypeId: text(stored?.leaveTypeId) || text(employee.leaveTypeId),
      attendanceType,
      zk,
    };
  });
}

// Re-apply raw ZKTeco punch times and presence on demand (toolbar action).
export function applyZkPunches(rows = []) {
  return rows.map((row) => {
    if (!row?.zk?.hasPunch) return row;
    return {
      ...row,
      inTime: row.zk.inTime || "",
      outTime: row.zk.outTime || "",
      attendanceType: "Present",
    };
  });
}
