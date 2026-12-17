import dayjs from "dayjs";
import { dateLabel } from "./employeeMealTrackFields.js";
export const defaults = () => ({
  sectorId: "",
  startDate: dayjs().subtract(1, "month").format("YYYY-MM-DD"),
  endDate: dayjs().format("YYYY-MM-DD"),
});
export function validate(form) {
  if (
    !form.startDate ||
    !form.endDate ||
    !dayjs(form.startDate).isValid() ||
    !dayjs(form.endDate).isValid()
  )
    return "Choose valid from and to dates.";
  return form.startDate > form.endDate
    ? "From date must be before the to date."
    : "";
}
export const qty = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
export function normalize(body) {
  const grouped = body?.data?.guestMeals ?? {};
  return Object.entries(grouped)
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([date, list]) =>
      (Array.isArray(list) ? list : []).map((r, i) => ({
        ...r,
        id: `${date}-${r.guestId}-${i}`,
        date,
        breakfast: qty(r.breakfast),
        lunch: qty(r.lunch),
        dinner: qty(r.dinner),
        total: qty(r.breakfast) + qty(r.lunch) + qty(r.dinner),
      }))
    );
}
export const pdfColumns = [
  { key: "date", label: "Date", width: 16, lines: (r) => [dateLabel(r.date)] },
  {
    key: "guest",
    label: "Guest",
    width: 23,
    lines: (r) => [
      r.guestName || "—",
      String(r.guestId ?? "—"),
      r.guestType || "—",
    ],
  },
  ...["breakfast", "lunch", "dinner", "total"].map((key) => ({
    key,
    label:
      key === "total" ? "Total meals" : key[0].toUpperCase() + key.slice(1),
    width: 8,
    lines: (r) => [String(r[key])],
  })),
  { key: "note", label: "Note", width: 29, lines: (r) => [r.note || "—"] },
];
