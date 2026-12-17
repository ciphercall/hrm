// Totals always use the visible page, including the current sort order.
export function sumColumn(rows, selector) {
  return rows.reduce((sum, row) => {
    const raw =
      typeof selector === "function"
        ? selector(row)
        : selector.split(".").reduce((value, key) => value?.[key], row);
    const value =
      typeof raw === "string" ? Number(raw.replaceAll(",", "")) : Number(raw);
    return sum + (Number.isFinite(value) ? value : 0);
  }, 0);
}

export function getColumnTotals(columns, rows) {
  return Object.fromEntries(
    columns.flatMap((column, index) => {
      if (!column.total) return [];
      const selectors =
        column.total === true
          ? [["", column.selector]]
          : typeof column.total === "function"
            ? [["", column.total]]
            : Object.entries(column.total);
      return [
        [
          index,
          selectors
            .filter(([, selector]) => selector)
            .map(([label, selector]) => ({
              label,
              value: (
                column.totalFormat ||
                ((value) =>
                  value.toLocaleString(undefined, { maximumFractionDigits: 2 }))
              )(sumColumn(rows, selector)),
            })),
        ],
      ];
    })
  );
}
