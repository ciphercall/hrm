/** Formats empty values and structured API values consistently across policy views. */
export const value = (input) =>
  input === null || input === undefined || input === ""
    ? "—"
    : typeof input === "object"
      ? JSON.stringify(input)
      : String(input);

/** Normalizes the boolean forms returned by the policy API. */
export const yes = (input) => input === true || input === 1 || input === "1";

export const scopes = [
  "global",
  "sector",
  "department",
  "designation",
  "employee",
].map((value) => ({
  value,
  label: value[0].toUpperCase() + value.slice(1),
}));

export const accruals = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly_fixed", label: "Yearly fixed" },
  { value: "manual_event", label: "Manual event" },
];

export const statuses = ["pending", "approved", "declined"].map((value) => ({
  value,
  label: value[0].toUpperCase() + value.slice(1),
}));

export const binary = [
  { value: "1", label: "Yes" },
  { value: "0", label: "No" },
];

/** Selects the first available leave-type label across API response variants. */
export const leaveType = (row) =>
  row.LeaveType?.lName ||
  row.leaveType?.lName ||
  row.newLeaveType?.leaveName ||
  "Leave policy";

/** Builds the policy name used in tables, dialogs, and printed output. */
export const policyLabel = (row) => `${leaveType(row)} · Policy #${row.id}`;

/** Resolves the selected scope to the global label or matching target record. */
export const target = (row) =>
  row.scopeType === "global"
    ? "Global"
    : row.scopeType === "employee"
      ? [
          row.employee?.first_name,
          row.employee?.last_name,
          row.employee?.emp_id,
        ]
          .filter(Boolean)
          .join(" ") || "—"
      : value(row[row.scopeType]?.name);

/** Returns independent empty filters; the default API limit remains 50. */
export const filterDefaults = () => ({
  companyId: "",
  newLeaveTypeId: "",
  scopeType: "",
  sectorId: "",
  departmentId: "",
  designationId: "",
  employeeId: "",
  accrualMethod: "",
  status: "",
  active: "",
  onDate: "",
  limit: "50",
});

/** Removes blank values before building the policy list query parameters. */
export const params = (filters) =>
  Object.fromEntries(
    Object.entries(filters).filter(
      ([, value]) => value !== "" && value !== null && value !== undefined
    )
  );

/** Creates the default policy form with the existing monthly/pending defaults. */
export const empty = () => ({
  companyId: "",
  newLeaveTypeId: "",
  scopeType: "global",
  sectorId: "",
  departmentId: "",
  designationId: "",
  employeeId: "",
  accrualMethod: "monthly",
  monthlyDays: "",
  yearlyDays: "",
  probationMonths: 0,
  prorataOnJoin: 1,
  yearlyProrataAfterProbation: 0,
  compoffDaysPerHolidayWork: "",
  compoffExpiryDays: "",
  active: 1,
  effectiveFrom: "",
  effectiveTo: "",
  monthlyForOfficer: "",
  monthlyForWorker: "",
  monthlyForSupervisor: "",
  status: "pending",
});

/** Converts a saved record to form values, including related-record IDs and dates. */
export function fromPolicy(row) {
  const defaults = empty();
  const form = {
    ...defaults,
    ...Object.fromEntries(
      Object.keys(defaults).map((key) => [key, row[key] ?? defaults[key]])
    ),
  };

  for (const key of [
    "company",
    "sector",
    "department",
    "designation",
    "employee",
  ]) {
    form[`${key}Id`] = String(row[key]?.id ?? row[`${key}Id`] ?? "");
  }
  form.newLeaveTypeId = String(
    row.LeaveType?.id ??
      row.leaveType?.id ??
      row.newLeaveType?.id ??
      row.newLeaveTypeId ??
      row.LeaveTypeId ??
      ""
  );
  for (const key of [
    "active",
    "prorataOnJoin",
    "yearlyProrataAfterProbation",
  ]) {
    form[key] = yes(form[key]) ? 1 : 0;
  }
  for (const key of ["effectiveFrom", "effectiveTo"])
    form[key] = String(form[key] || "").slice(0, 10);
  return form;
}

/** Converts numeric fields to numbers and empty optional values to null for the API. */
export function policyPayload(form) {
  const numericFields = [
    "probationMonths",
    "active",
    "prorataOnJoin",
    "yearlyProrataAfterProbation",
  ];
  return Object.fromEntries(
    Object.keys(empty()).map((key) => [
      key,
      numericFields.includes(key)
        ? Number(form[key] || 0)
        : form[key] === ""
          ? null
          : form[key],
    ])
  );
}

/** Declares field order and type for policy creation and edit steps. */
export const groups = [
  {
    title: "Policy & scope",
    fields: [
      ["companyId", "Company", "companies"],
      ["newLeaveTypeId", "Leave type", "leaveTypes"],
      ["scopeType", "Scope type", "scopes"],
      ["sectorId", "Sector", "sectors"],
      ["departmentId", "Department", "departments"],
      ["designationId", "Designation", "designations"],
      ["employeeId", "Employee", "employees"],
      ["active", "Active", "binary"],
    ],
  },
  {
    title: "Accrual & eligibility",
    fields: [
      ["accrualMethod", "Accrual method", "accruals"],
      ["monthlyDays", "Monthly days", "number"],
      ["yearlyDays", "Yearly days", "number"],
      ["probationMonths", "Probation months", "integer"],
      ["prorataOnJoin", "Prorata on joining", "binary"],
      [
        "yearlyProrataAfterProbation",
        "Yearly prorata after probation",
        "binary",
      ],
      ["compoffDaysPerHolidayWork", "Compoff days / holiday work", "number"],
      ["compoffExpiryDays", "Compoff expiry days", "integer"],
      ["monthlyForOfficer", "Monthly limit · officer", "number"],
      ["monthlyForWorker", "Monthly limit · worker", "number"],
      ["monthlyForSupervisor", "Monthly limit · supervisor", "number"],
      ["effectiveFrom", "Effective from", "date"],
      ["effectiveTo", "Effective to", "date"],
    ],
  },
  { title: "Review & save", fields: [] },
];

/** Validates required targets, date order, and numeric field constraints. */
export function validate(form) {
  if (!form.newLeaveTypeId) return "Choose a leave type.";
  const scopeKey = `${form.scopeType}Id`;
  if (form.scopeType !== "global" && !form[scopeKey])
    return "Choose a target for the selected scope.";
  if (
    form.effectiveFrom &&
    form.effectiveTo &&
    form.effectiveFrom > form.effectiveTo
  ) {
    return "Effective to must be on or after Effective from.";
  }
  for (const group of groups) {
    for (const [key, label, type] of group.fields) {
      if (!["number", "integer"].includes(type) || form[key] === "") continue;
      const number = Number(form[key]);
      if (
        !Number.isFinite(number) ||
        number < 0 ||
        (type === "integer" && !Number.isInteger(number))
      ) {
        return `${label} must be a valid non-negative ${type === "integer" ? "whole number" : "number"}.`;
      }
    }
  }
  return "";
}

/** Maps numeric, date, and binary policy inputs into reusable detail definitions. */
export const detailFields = groups
  .flatMap((group) => group.fields)
  .filter(([, , type]) =>
    ["number", "integer", "date", "binary"].includes(type)
  )
  .map(([key, label, type]) => ({
    key,
    label,
    value: (row) =>
      type === "binary" ? (yes(row[key]) ? "Yes" : "No") : value(row[key]),
  }))
  .concat([
    { key: "crBy", label: "Created by", value: (row) => value(row.crBy) },
    { key: "appBy", label: "Approved by", value: (row) => value(row.appBy) },
  ]);

/** Defines the shared policy columns and the text lines rendered in PDF output. */
export const pdfColumns = [
  {
    key: "policy",
    label: "Policy / Company",
    width: "16%",
    lines: (row) => [
      policyLabel(row),
      value(row.company?.nameEn || row.company?.name),
    ],
  },
  {
    key: "scope",
    label: "Scope / Target",
    width: "12%",
    lines: (row) => [value(row.scopeType), target(row)],
  },
  {
    key: "accrual",
    label: "Accrual",
    width: "11%",
    lines: (row) => [
      value(row.accrualMethod),
      row.accrualMethod === "monthly"
        ? `${value(row.monthlyDays)} days / month`
        : row.accrualMethod === "yearly_fixed"
          ? `${value(row.yearlyDays)} days / year`
          : "Manual event",
    ],
  },
  {
    key: "eligibility",
    label: "Eligibility",
    width: "14%",
    lines: (row) => [
      `Probation: ${value(row.probationMonths)} months`,
      `Prorata on join: ${yes(row.prorataOnJoin) ? "Yes" : "No"}`,
      `Yearly prorata: ${yes(row.yearlyProrataAfterProbation) ? "Yes" : "No"}`,
    ],
  },
  {
    key: "compoff",
    label: "Compoff rules",
    width: "12%",
    lines: (row) => [
      `Per holiday: ${value(row.compoffDaysPerHolidayWork)} days`,
      `Expiry: ${value(row.compoffExpiryDays)} days`,
    ],
  },
  {
    key: "monthlyLimits",
    label: "Monthly limits",
    width: "13%",
    lines: (row) => [
      `Officer: ${value(row.monthlyForOfficer)}`,
      `Worker: ${value(row.monthlyForWorker)}`,
      `Supervisor: ${value(row.monthlyForSupervisor)}`,
    ],
  },
  {
    key: "effective",
    label: "Effective",
    width: "10%",
    lines: (row) => [value(row.effectiveFrom), value(row.effectiveTo)],
  },
  {
    key: "status",
    label: "Status / Approval",
    width: "12%",
    lines: (row) => [
      `${value(row.status)} · ${yes(row.active) ? "Active" : "Inactive"}`,
      `Created: ${value(row.crBy)}`,
      `Approved: ${value(row.appBy)}`,
    ],
  },
].map((column) => ({
  ...column,
  fontSize: 9,
  headerFontSize: 8,
  paddingHorizontal: 3,
  paddingVertical: 2,
}));
