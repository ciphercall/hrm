import EmployeeService from "@/services/EmployeeService";
import NewLeaveYearService from "@/services/NewLeaveYearService";
import NewLeaveTypeService from "@/services/NewLeaveTypeService";
export async function loadAdjustmentOptions() {
  const results = await Promise.allSettled([
    new EmployeeService().getEmpList(),
    new NewLeaveYearService().getAll(),
    new NewLeaveTypeService().getAll(),
  ]);
  const keys = ["employees", "years", "types"],
    options = {},
    errors = [];
  results.forEach((result, index) => {
    const key = keys[index];
    if (result.status === "rejected") {
      errors.push(key);
      return;
    }
    options[key] = (result.value || []).map((row) => ({
      value: String(row.id),
      label:
        key === "employees"
          ? [row.emp_id, row.first_name, row.last_name]
              .filter(Boolean)
              .join(" ")
          : key === "years"
            ? String(row.year)
            : [row.leaveName, row.code].filter(Boolean).join(" · "),
    }));
  });
  return {
    options,
    error: errors.length ? `Unable to load ${errors.join(", ")}.` : "",
  };
}
