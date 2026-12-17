/**
 * Pure pagination helper for the check-ins print sheets. Pages break both
 * ways: at most 31 day-columns across (A4 landscape) and as many employee
 * rows per sheet as fit on one page. Kept free of React/DOM imports so the
 * thresholds can be asserted directly by tests/checkinPrintSheets.test.mjs.
 */

export const MAX_DAYS_PER_PAGE = 31;

// Rows that fit one A4 landscape sheet at each column count (verified
// against the baked Docker stacks; tightened if a sheet ever spills).
export function rowsPerSheet(dayCount) {
  if (dayCount <= 7) return 30;
  if (dayCount <= 14) return 22;
  if (dayCount <= 21) return 16;
  return 12;
}

const chunk = (items, size) => {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
};

export function buildPrintSheets(employees, dates) {
  const dayChunks = chunk(dates, MAX_DAYS_PER_PAGE);
  const sheets = [];

  for (const days of dayChunks) {
    const perSheet = rowsPerSheet(days.length);
    for (const rows of chunk(employees, perSheet)) {
      sheets.push({ days, rows });
    }
  }

  return sheets.map((sheet, index) => ({
    ...sheet,
    page: index + 1,
    totalPages: sheets.length,
  }));
}
