export const text = (value) =>
  value === null || value === undefined || value === "" ? "—" : String(value);
export const yes = (value) =>
  value === true || value === 1 || value === "1" || value === "true";
export const name = (row) => row.lName || "Leave type";
export const statuses = [
  { value: "approved", label: "Approved" },
  { value: "declined", label: "Declined" },
];
export const empty = () => ({
  companyId: "3",
  lName: "",
  code: "",
  days: "",
  isPaid: false,
  resetYearly: true,
  allowNegative: false,
  description: "",
  status: "",
});
export function fromType(row) {
  return {
    ...empty(),
    companyId: String(row.company?.id ?? row.companyId ?? ""),
    lName: row.lName ?? "",
    code: row.code ?? "",
    days: row.days ?? "",
    isPaid: yes(row.isPaid),
    resetYearly: yes(row.resetYearly),
    allowNegative: yes(row.allowNegative),
    description: row.description ?? "",
    status: row.status ?? "",
  };
}
export function validateForm(form) {
  return !form.companyId || !form.lName.trim() || !form.code.trim()
    ? "Choose a company and enter a leave name and code."
    : String(form.days).trim() === "" ||
        !Number.isFinite(Number(form.days)) ||
        Number(form.days) < 0
      ? "Enter valid non-negative leave days."
      : "";
}
export function typePayload(form, edit = false) {
  const payload = new FormData();
  for (const key of [
    "companyId",
    "lName",
    "code",
    "days",
    "description",
    "status",
  ])
    payload.append(key, form[key] ?? "");
  payload.append("isPaid", form.isPaid ? "1" : "0");
  for (const key of ["resetYearly", "allowNegative"])
    payload.append(
      key,
      edit ? (form[key] ? "1" : "0") : form[key] ? "true" : "false"
    );
  if (edit) payload.append("_method", "PATCH");
  return payload;
}
export const defaults = () => ({
  search: "",
  company: "",
  paid: "",
  status: "",
});
export function filterTypes(rows, filters) {
  return rows.filter(
    (row) =>
      (!filters.search ||
        [row.lName, row.code, row.description]
          .join(" ")
          .toLowerCase()
          .includes(filters.search.trim().toLowerCase())) &&
      (!filters.company ||
        String(row.company?.id ?? row.companyId) === filters.company) &&
      (!filters.paid || yes(row.isPaid) === (filters.paid === "1")) &&
      (!filters.status || String(row.status).toLowerCase() === filters.status)
  );
}
export const detailFields = [
  {
    key: "description",
    label: "Description",
    value: (row) => text(row.description),
  },
  {
    key: "reset",
    label: "Reset yearly",
    value: (row) => (yes(row.resetYearly) ? "Yes" : "No"),
  },
  {
    key: "negative",
    label: "Allow negative",
    value: (row) => (yes(row.allowNegative) ? "Yes" : "No"),
  },
];
export const pdfColumns = [
  {
    key: "type",
    label: "Leave type",
    width: "16%",
    lines: (row) => [name(row), text(row.code)],
  },
  {
    key: "company",
    label: "Company",
    width: "18%",
    lines: (row) => [text(row.company?.nameEn || row.company?.name)],
  },
  {
    key: "days",
    label: "Days / Payment",
    width: "14%",
    lines: (row) => [
      text(row.days) + " days",
      yes(row.isPaid) ? "Paid" : "Unpaid",
    ],
  },
  {
    key: "rules",
    label: "Rules",
    width: "17%",
    lines: (row) => [
      "Reset yearly: " + (yes(row.resetYearly) ? "Yes" : "No"),
      "Allow negative: " + (yes(row.allowNegative) ? "Yes" : "No"),
    ],
  },
  {
    key: "description",
    label: "Description",
    width: "23%",
    lines: (row) => [text(row.description)],
  },
  {
    key: "status",
    label: "Status",
    width: "12%",
    lines: (row) => [text(row.status)],
  },
].map((column) => ({
  ...column,
  fontSize: 9,
  headerFontSize: 8,
  paddingHorizontal: 3,
  paddingVertical: 2,
}));
