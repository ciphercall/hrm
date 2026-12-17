import Select2 from "react-select";
import ReactSelect from "react-select";

const scopeOptions = [
  { value: "", label: "All Scope" },
  { value: "global", label: "Global" },
  { value: "sector", label: "Sector" },
  { value: "department", label: "Department" },
  { value: "designation", label: "Designation" },
  { value: "employee", label: "Employee" },
];

const accrualOptions = [
  { value: "", label: "All Accrual" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly_fixed", label: "Yearly Fixed" },
  { value: "manual_event", label: "Manual Event" },
];

const statusOptions = [
  { value: "", label: "All Status" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "declined", label: "Declined" },
];

const makeOptions = (
  list = [],
  labelKey = "name",
  valueKey = "id",
  firstLabel = "All"
) => {
  const mapped = (list || []).map((x) => ({
    value: String(x?.[valueKey]),
    label: x?.[labelKey] ?? x?.nameEn ?? x?.name ?? `#${x?.[valueKey]}`,
  }));
  return [{ value: "", label: firstLabel }, ...mapped];
};

export default function NewLeavePolicyFilters({
  f,
  setF,
  options = {},
  onSearch,
  onReset,
}) {
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));

  const companyOptions = makeOptions(
    options.companies,
    "nameEn",
    "id",
    "All Company"
  );
  const leaveTypeOptions = [
    { value: "", label: "All Leave Type" },
    ...(options.leaveTypes || []).map((x) => ({
      value: String(x.id),
      label: `${x.code ?? ""} - ${x.leaveName ?? ""}`.trim(),
    })),
  ];
  const sectorOptions = makeOptions(
    options.sectors,
    "name",
    "id",
    "All Sector"
  );
  const deptOptions = makeOptions(
    options.departments,
    "name",
    "id",
    "All Department"
  );
  const desigOptions = makeOptions(
    options.designations,
    "name",
    "id",
    "All Designation"
  );
  const employeeOptions = [
    { value: "", label: "All Employee" },
    ...(options.employees || []).map((e) => ({
      value: String(e.id),
      label: `${e.emp_id ?? e.employeeId ?? ""} - ${
        e.first_name ?? e.employeeName ?? ""
      } ${e.last_name ?? ""}`.trim(),
    })),
  ];

  return (
    <div className="rounded-xl border bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          Filters
        </div>
      </div>

      {/*  All dropdowns are Select2 (searchable) */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
        <div>
          <label className="form-label">Company</label>
          <Select2
            label="Company"
            options={companyOptions}
            value={f.companyId || ""}
            onChange={(v) => set("companyId", v)}
            className="react-select"
            classNamePrefix="select"
          />
        </div>
        <div>
          <label className="form-label">Leave Type</label>
          <Select2
            label="Leave Type"
            options={leaveTypeOptions}
            value={f.newLeaveTypeId || ""}
            onChange={(v) => set("newLeaveTypeId", v)}
            className="react-select"
            classNamePrefix="select"
          />
        </div>
        <div>
          <label className="form-label">Scope Type</label>
          <Select2
            options={scopeOptions}
            value={f.scopeType || ""}
            onChange={(v) => set("scopeType", v)}
            className="react-select"
            classNamePrefix="select"
          />
        </div>
        <div>
          <label className="form-label">Accrual Method</label>
          <Select2
            options={accrualOptions}
            value={f.accrualMethod || ""}
            onChange={(v) => set("accrualMethod", v)}
            className="react-select"
            classNamePrefix="select"
          />
        </div>
        <div>
          <label className="form-label">Sector</label>
          <Select2
            options={sectorOptions}
            value={f.sectorId || ""}
            onChange={(v) => set("sectorId", v)}
            className="react-select"
            classNamePrefix="select"
          />
        </div>
        <div>
          <label className="form-label">Department</label>
          <Select2
            options={deptOptions}
            value={f.departmentId || ""}
            onChange={(v) => set("departmentId", v)}
            className="react-select"
            classNamePrefix="select"
          />
        </div>
        <div>
          <label className="form-label">Designation</label>
          <Select2
            options={desigOptions}
            value={f.designationId || ""}
            onChange={(v) => set("designationId", v)}
            className="react-select"
            classNamePrefix="select"
          />
        </div>
        <div>
          <label className="form-label">Employee</label>
          <Select2
            options={employeeOptions}
            value={f.employeeId || ""}
            onChange={(v) => set("employeeId", v)}
            className="react-select"
            classNamePrefix="select"
          />
        </div>

        <div>
          <label className="form-label">Status</label>
          <Select2
            options={statusOptions}
            value={f.status || ""}
            onChange={(v) => set("status", v)}
            className="react-select"
            classNamePrefix="select"
          />
        </div>

        <div>
          <label className="form-label">On Date</label>
          <input
            type="date"
            className="w-full rounded-lg border px-3 py-[10px] text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
            value={f.onDate || ""}
            onChange={(e) => set("onDate", e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSearch}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Search
          </button>

          <button
            type="button"
            onClick={onReset}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
