const local = "http://127.0.0.1:8095";
const remote = "https://attendance.ciphercall.dev";

export const attendanceApiBase = (
  import.meta.env.VITE_ATTENDANCE_API_URL?.trim() ||
  (import.meta.env.DEV ? local : remote)
).replace(/\/$/, "");
