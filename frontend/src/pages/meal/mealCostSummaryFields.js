import {
  transform as dailyTransform,
  count,
  pdfColumns as dailyColumns,
} from "./sectorSummaryFields.js";
export function transform(data, month) {
  const report = dailyTransform(data, month);
  const entries = Object.values(data || {}).filter(
    (r) => r && typeof r === "object"
  );
  report.rows = report.rows.map((row, i) => {
    const employee = entries[i],
      total =
        employee.totalMeals == null ? row.total : count(employee.totalMeals),
      average = count(employee.avgCost);
    return {
      ...row,
      history: row.history.map(count),
      total,
      average,
      amount: Math.round(total * average),
      other: count(
        employee.otherSectorMeals?.totalMeals ?? employee.otherSectorMeals
      ),
      breakdown: Object.entries(employee.otherSectorMeals?.sectorMeals || {})
        .map(([sector, qty]) => `${sector}: ${count(qty)}`)
        .join(" · "),
    };
  });
  return report;
}
export function pdfColumns(headers, month) {
  const columns = dailyColumns(headers, month);
  columns.splice(
    columns.length - 1,
    0,
    {
      key: "average",
      label: "Avg. cost",
      width: 6,
      fontSize: 8,
      headerFontSize: 8,
      align: "center",
      paddingHorizontal: 5,
      paddingVertical: 5,
      lines: (r) => [String(r.average ?? "—")],
    },
    {
      key: "amount",
      label: "Amount",
      width: 7,
      fontSize: 8,
      headerFontSize: 8,
      align: "center",
      paddingHorizontal: 5,
      paddingVertical: 5,
      lines: (r) => [String(r.amount)],
    }
  );
  return columns;
}

export { count };
