export function pdfColumnLines(column, row) {
  const result =
    typeof column.lines === "function"
      ? column.lines(row)
      : typeof column.value === "function"
        ? column.value(row)
        : typeof column.selector === "function"
          ? column.selector(row)
          : row?.[column.key];
  return Array.isArray(result) ? result : [result ?? "—"];
}
