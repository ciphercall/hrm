import { value, dateLabel } from "../attendance/attendanceFields.js";
import { sectorNamesWithCodes } from "../../utils/sectorDisplay.js";
export { value, dateLabel };
export const types = ["Contractual", "Visited", "Out Country"].map((value) => ({
  value,
  label: value,
}));
export const statusOptions = ["approved", "declined", "pending"].map(
  (value) => ({ value, label: value[0].toUpperCase() + value.slice(1) })
);
export const guestName = (row) => row.guestName || "Guest";
export const sectorNames = (row) =>
  Array.isArray(row.sectors)
    ? sectorNamesWithCodes(row.sectors)
    : value(row.sectors);
export const person = (input) =>
  input && typeof input === "object"
    ? input.name ||
      [input.first_name, input.last_name].filter(Boolean).join(" ") ||
      String(input.id ?? "—")
    : value(input);
const personId = (input) =>
  input && typeof input === "object" ? (input.id ?? "") : (input ?? "");
export const hasMeal = (row) =>
  ["yes", "true", "1"].includes(String(row.guestMeal).toLowerCase());
export const empty = () => ({
  guestName: "",
  guestPhoneNumber: "",
  guestType: "",
  guestMeal: false,
  sectorIds: [],
  comeFrom: "",
  comeDate: "",
  goDate: "",
  guestDetails: "",
  note: "",
  crBy: "",
  appBy: "",
  status: "",
});
export function fromGuest(row) {
  return {
    ...empty(),
    ...Object.fromEntries(
      Object.keys(empty())
        .filter(
          (key) => !["sectorIds", "guestMeal", "crBy", "appBy"].includes(key)
        )
        .map((key) => [key, row[key] ?? ""])
    ),
    comeDate: String(row.comeDate || "").slice(0, 10),
    goDate: String(row.goDate || "").slice(0, 10),
    guestMeal: hasMeal(row),
    sectorIds: (row.sectors || []).map((sector) => String(sector.id)),
    crBy: personId(row.crBy),
    appBy: personId(row.appBy),
  };
}
export function guestPayload(form, edit = false) {
  const payload = new FormData();
  for (const key of Object.keys(empty()).filter(
    (key) => !["sectorIds", "guestMeal"].includes(key)
  ))
    payload.append(key, form[key] ?? "");
  payload.append("guestMeal", form.guestMeal ? "Yes" : "No");
  form.sectorIds.forEach((id) => payload.append("sectorIds[]", id));
  if (edit) payload.append("_method", "PATCH");
  return payload;
}
export const defaults = () => ({
  guestId: "",
  name: "",
  phone: "",
  from: "",
  status: "",
  start: "",
  end: "",
});
export function validateGuest(form) {
  if (
    !form.guestName.trim() ||
    !form.guestPhoneNumber.trim() ||
    !form.guestType ||
    !form.sectorIds.length
  )
    return {
      step: 0,
      message: "Enter a guest name, phone, type and at least one sector.",
    };
  if (
    !form.comeFrom.trim() ||
    !form.comeDate ||
    !form.goDate ||
    form.goDate < form.comeDate
  )
    return {
      step: 1,
      message:
        "Enter the origin and visit dates. Departure must be on or after arrival.",
    };
  return null;
}
export const detailFields = [
  {
    key: "guestDetails",
    label: "Guest details",
    value: (row) => value(row.guestDetails),
  },
  { key: "note", label: "Note", value: (row) => value(row.note) },
  { key: "creator", label: "Created by", value: (row) => person(row.crBy) },
  { key: "approver", label: "Approved by", value: (row) => person(row.appBy) },
];
export const pdfColumns = [
  {
    key: "guest",
    label: "Guest",
    width: "22%",
    fontSize: 9,
    headerFontSize: 9,
    paddingHorizontal: 5,
    paddingVertical: 4,
    lines: (row) => [
      guestName(row),
      value(row.guestId),
      value(row.guestPhoneNumber),
    ],
  },
  {
    key: "scope",
    label: "Type / Sectors",
    width: "24%",
    fontSize: 9,
    headerFontSize: 9,
    paddingHorizontal: 5,
    paddingVertical: 4,
    lines: (row) => [value(row.guestType), sectorNames(row)],
  },
  {
    key: "visit",
    label: "Visit",
    width: "26%",
    fontSize: 9,
    headerFontSize: 9,
    paddingHorizontal: 5,
    paddingVertical: 4,
    lines: (row) => [
      value(row.comeFrom),
      "Arrives " + dateLabel(row.comeDate),
      "Departs " + dateLabel(row.goDate),
    ],
  },
  {
    key: "meal",
    label: "Meal",
    width: "10%",
    fontSize: 9,
    headerFontSize: 9,
    paddingHorizontal: 5,
    paddingVertical: 4,
    value: (row) => (hasMeal(row) ? "Yes" : "No"),
  },
  {
    key: "status",
    label: "Status / Approval",
    width: "18%",
    fontSize: 9,
    headerFontSize: 9,
    paddingHorizontal: 5,
    paddingVertical: 4,
    lines: (row) => [
      value(row.status),
      "By " + person(row.crBy),
      "Approved by " + person(row.appBy),
    ],
  },
];
