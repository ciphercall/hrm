import dayjs from "dayjs";
export const defaults = () => ({
  employeeId: "",
  startDate: dayjs().subtract(1, "month").format("YYYY-MM-DD"),
  endDate: dayjs().format("YYYY-MM-DD"),
});
export function validate(form) {
  if (!form.employeeId || form.employeeId === "undefined")
    return "Select an employee.";
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(form.startDate) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(form.endDate) ||
    !dayjs(form.startDate).isValid() ||
    !dayjs(form.endDate).isValid()
  )
    return "Choose valid from and to dates.";
  if (form.startDate > form.endDate)
    return "From date must be before the to date.";
  return "";
}
export function normalize(records) {
  const days = new Map();
  for (const row of Array.isArray(records) ? records : []) {
    if (!row?.date) continue;
    const date = String(row.date).slice(0, 10);
    if (!days.has(date))
      days.set(date, { id: date, date, sectors: [], total: 0 });
    const value = Number(row.mealCount),
      count = Number.isFinite(value) ? value : 0;
    const day = days.get(date);
    day.sectors.push({ name: row.sectorName || "—", count });
    day.total += count;
  }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}
export const dateLabel = (date) => dayjs(date).format("DD MMM YYYY · ddd");
export const pdfColumns = [
  {
    key: "date",
    label: "Date",
    width: "25%",
    lines: (r) => [dateLabel(r.date)],
  },
  {
    key: "sectors",
    label: "Sector / Meals",
    width: "55%",
    lines: (r) => r.sectors.map((s) => `${s.name}: ${s.count}`),
  },
  {
    key: "total",
    label: "Total meals",
    width: "20%",
    lines: (r) => [String(r.total)],
  },
];
