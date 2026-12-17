import dayjs from "dayjs";

export function attendanceDates(start, end) {
  if (
    !start ||
    !end ||
    !dayjs(start).isValid() ||
    !dayjs(end).isValid() ||
    dayjs(start).isAfter(dayjs(end))
  )
    return [];
  const dates = [];
  for (
    let date = dayjs(start);
    !date.isAfter(dayjs(end), "day");
    date = date.add(1, "day")
  )
    dates.push(date.format("YYYY-MM-DD"));
  return dates;
}

export function buildSectorSummary(records, dates) {
  const employees = new Map();
  for (const record of records || []) {
    if (!record.date || !dayjs(record.date).isValid()) continue;
    const date = dayjs(record.date).format("YYYY-MM-DD");
    if (!dates.includes(date)) continue;
    for (const detail of record.attendance || record.attendanceDetails || []) {
      if (detail.empId == null) continue;
      const key = String(detail.empId);
      const employee = employees.get(key) || {
        id: key,
        empId: detail.empId,
        empName: detail.empName || "Employee",
        days: {},
      };
      if (detail.empName) employee.empName = detail.empName;
      employee.days[date] =
        String(detail.attendanceType || "")
          .slice(0, 1)
          .toUpperCase() || "—";
      employees.set(key, employee);
    }
  }
  return [...employees.values()]
    .map((employee) => {
      const totals = { P: 0, A: 0, L: 0, H: 0 };
      for (const date of dates)
        if (employee.days[date] in totals) totals[employee.days[date]]++;
      return { ...employee, totals };
    })
    .sort((a, b) =>
      String(a.empId).localeCompare(String(b.empId), undefined, {
        numeric: true,
        sensitivity: "base",
      })
    )
    .map((employee, index) => ({ ...employee, serial: index + 1 }));
}

export const attendanceLabels = {
  P: "Present",
  A: "Absent",
  L: "Leave",
  H: "Holiday",
};
export const attendancePrintColors = {
  P: "#14b8a6",
  A: "#f43f5e",
  L: "#d99a16",
  H: "#a78bfa",
};
export function summaryPrintColumns(dates) {
  const dayWidth = 68 / Math.max(1, dates.length);
  const dateFormat =
    dates.length &&
    dayjs(dates[0]).year() !== dayjs(dates[dates.length - 1]).year()
      ? "DD MMM YYYY"
      : "DD MMM";
  return [
    {
      key: "serial",
      label: "SN",
      width: "3%",
      fontSize: 8,
      align: "center",
      paddingHorizontal: 1,
      paddingVertical: 5,
      lines: (row) => [String(row.serial)],
    },
    {
      key: "employee",
      label: "Employee",
      width: "13%",
      fontSize: 8,
      singleLine: true,
      paddingHorizontal: 5,
      paddingVertical: 5,
      lines: (row) => [`${row.empName} · ${row.empId}`],
    },
    ...dates.map((date) => ({
      key: date,
      label: dayjs(date).format(dateFormat),
      headerLabel: `${dayjs(date).format(dateFormat.replaceAll(" ", "\n"))}\n${dayjs(date).format("ddd")}`,
      width: `${dayWidth}%`,
      fontSize: Math.min(8, 210 / Math.max(1, dates.length)),
      paddingHorizontal: 1,
      paddingVertical: 4,
      align: "center",
      color: (row) => attendancePrintColors[row.days[date]] || "#64748b",
      lines: (row) => [row.days[date] || "—"],
    })),
    ...Object.entries(attendanceLabels).map(([key, label]) => ({
      key,
      label,
      headerLabel: `T.${key}`,
      width: "4%",
      fontSize: 8,
      paddingHorizontal: 1,
      paddingVertical: 4,
      align: "center",
      color: () => attendancePrintColors[key],
      lines: (row) => [String(row.totals[key])],
    })),
  ];
}
