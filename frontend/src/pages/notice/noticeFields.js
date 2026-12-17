import { value, dateLabel } from "../attendance/attendanceFields.js";
export { value, dateLabel };
export const types = [
  "Meeting Notices",
  "Leave Notices",
  "Performance Notices",
  "Termination Notices",
  "Promotion Notices",
  "Benefit Notices",
  "Safety Notices",
  "Policy Notices",
].map((value) => ({ value, label: value }));
export const statusOptions = ["approved", "declined", "pending"].map(
  (value) => ({ value, label: value[0].toUpperCase() + value.slice(1) })
);
export const noticeName = (row) => row.nTitle || "Notice";
export const departmentName = (row) =>
  row.department?.name || row.departmentName || "—";
export const empty = () => ({
  nTitle: "",
  nType: "",
  departmentId: "",
  postDate: "",
  endDate: "",
  content: "",
  crBy: "",
  status: "",
});
export function fromNotice(row) {
  return {
    ...empty(),
    nTitle: row.nTitle || "",
    nType: row.nType || "",
    departmentId: String(row.department?.id ?? row.departmentId ?? ""),
    postDate: String(row.postDate || "").slice(0, 10),
    endDate: String(row.endDate || "").slice(0, 10),
    content: row.content || "",
    crBy: row.crBy || "",
    status: row.status || "",
  };
}
export function noticePayload(form, edit = false, image = null) {
  const payload = new FormData();
  for (const key of Object.keys(empty())) payload.append(key, form[key] ?? "");
  if (image) payload.append("image", image);
  if (edit) payload.append("_method", "PATCH");
  return payload;
}
export const filterDefaults = () => ({
  noticeId: "",
  name: "",
  type: "",
  department: "",
  status: "",
  start: "",
  end: "",
});
export const detailFields = [];
export const pdfColumns = [
  {
    key: "notice",
    label: "Notice",
    width: "20%",
    lines: (row) => [noticeName(row), value(row.noticeId)],
  },
  {
    key: "scope",
    label: "Type / Department",
    width: "17%",
    lines: (row) => [value(row.nType), departmentName(row)],
  },
  {
    key: "schedule",
    label: "Schedule",
    width: "16%",
    lines: (row) => [
      `Posted ${dateLabel(row.postDate)}`,
      `Ends ${dateLabel(row.endDate)}`,
    ],
  },
  {
    key: "content",
    label: "Content",
    width: "25%",
    lines: (row) => [value(row.content)],
  },
  {
    key: "creator",
    label: "Created by",
    width: "10%",
    lines: (row) => [value(row.crBy)],
  },
  {
    key: "status",
    label: "Status",
    width: "8%",
    status: true,
    lines: (row) => [value(row.status)],
  },
].map((column) => ({
  ...column,
  width: `${(parseFloat(column.width) / 96) * 100}%`,
  fontSize: 9,
  headerFontSize: 8,
  paddingHorizontal: 4,
  paddingVertical: 4,
}));
