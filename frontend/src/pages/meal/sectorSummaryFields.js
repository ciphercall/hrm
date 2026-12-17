import dayjs from "dayjs";
export const count = (value) =>
  Number.isFinite(Number(value)) ? Number(value) : 0;
export function transform(summary, month) {
  const days = dayjs(month + "-01").daysInMonth();
  const headers = Array.from({ length: days }, (_, i) => i + 1);
  const rows = Object.entries(summary || {})
    .filter(([, r]) => r && typeof r === "object")
    .map(([key, r], i) => {
      const history = headers.map((d) => {
        const value = r.counts?.[month + "-" + String(d).padStart(2, "0")];
        return value == null ? "—" : count(value);
      });
      return {
        id: key,
        sn: i + 1,
        name: r.empName || "—",
        outsider: !!r.outsider,
        history,
        total: history.reduce((s, v) => s + count(v), 0),
        other: count(r.otherSectorMeals),
      };
    });
  return { headers, rows };
}
export function pdfColumns(headers, month) {
  return [
    {
      key: "sn",
      label: "SN",
      width: 3,
      fontSize: 8,
      headerFontSize: 8,
      align: "center",
      paddingHorizontal: 5,
      paddingVertical: 5,
      lines: (r) => [String(r.sn)],
    },
    {
      key: "name",
      label: "Employee",
      width: 20,
      fontSize: 9,
      headerFontSize: 9,
      align: "center",
      paddingHorizontal: 5,
      paddingVertical: 5,
      lines: (r) => [r.name, ...(r.outsider ? ["Outsider"] : [])],
    },
    ...headers.map((d, i) => ({
      key: "day" + d,
      label: month
        ? dayjs(`${month}-${String(d).padStart(2, "0")}`).format("DD MMM ddd")
        : String(d),
      headerLabel: month
        ? dayjs(`${month}-${String(d).padStart(2, "0")}`).format("DD\nMMM\nddd")
        : String(d),
      width: 2,
      fontSize: 8,
      headerFontSize: month ? 6 : 8,
      align: "center",
      paddingHorizontal: 1,
      paddingVertical: 3,
      lines: (r) => [String(r.history[i])],
    })),
    {
      key: "total",
      label: "Total meals",
      width: 5,
      fontSize: 8,
      headerFontSize: 8,
      align: "center",
      paddingHorizontal: 5,
      paddingVertical: 5,
      lines: (r) => [String(r.total)],
    },
    {
      key: "other",
      label: "Other sector",
      width: 5,
      fontSize: 8,
      headerFontSize: 8,
      align: "center",
      paddingHorizontal: 5,
      paddingVertical: 5,
      lines: (r) => [String(r.other)],
    },
  ];
}
