import CompanyService from "@/services/CompanyService";
import SectorService from "@/services/SectorService";
import DepartmentService from "@/services/DepartmentService";
import DesignationService from "@/services/DesignationService";
import EmployeeService from "@/services/EmployeeService";
import LeaveTypeService from "@/services/LeaveTypeService";
export async function loadPolicyOptions() {
  const entries = [
    ["companies", new CompanyService()],
    ["sectors", new SectorService()],
    ["departments", new DepartmentService()],
    ["designations", new DesignationService()],
    ["employees", new EmployeeService()],
    ["leaveTypes", new LeaveTypeService()],
  ];
  const results = await Promise.allSettled(
    entries.map(([key, service]) =>
      key === "employees" ? service.getEmpList() : service.getAll()
    )
  );
  const options = {};
  const errors = [];
  results.forEach((result, index) => {
    const key = entries[index][0];
    if (result.status === "rejected") {
      errors.push(key);
      return;
    }
    options[key] = (result.value || []).map((row) => ({
      value: String(row.id),
      label:
        key === "employees"
          ? [row.emp_id, row.first_name || row.employeeName, row.last_name]
              .filter(Boolean)
              .join(" ")
          : key === "leaveTypes"
            ? row.lName || row.leaveName || String(row.id)
            : row.nameEn || row.name || String(row.id),
    }));
  });
  return {
    options,
    error: errors.length ? `Unable to load ${errors.join(", ")}.` : "",
  };
}
