export function validMonth(input) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(input || "");
}
export function normalizeMonth(input) {
  const match = String(input || "").match(/^(\d{4})-(\d{1,2})(?:-|$)/);
  const result = match ? `${match[1]}-${match[2].padStart(2, "0")}` : "";
  return validMonth(result) ? result : "";
}
export function closingError(form) {
  if (!validMonth(form.fromMonth) || !validMonth(form.toMonth))
    return "Select valid From and To months.";
  if (form.fromMonth > form.toMonth)
    return "To month must be on or after From month.";
  if (
    form.interestRate === "" ||
    !Number.isFinite(Number(form.interestRate)) ||
    Number(form.interestRate) < 0
  )
    return "Enter a valid non-negative interest rate.";
  return "";
}
export function closingPayload(form) {
  return {
    fromMonth: form.fromMonth,
    toMonth: form.toMonth,
    interestRate: form.interestRate,
  };
}
export function closingMonthCount(from, to) {
  if (!validMonth(from) || !validMonth(to) || from > to) return 0;
  const [fy, fm] = from.split("-").map(Number),
    [ty, tm] = to.split("-").map(Number);
  return (ty - fy) * 12 + tm - fm + 1;
}
