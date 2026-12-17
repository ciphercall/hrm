import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import LeaveService from "@/services/LeaveService";
import EmployeeFacilityService from "@/services/EmployeeFacilityService";
import EmployeeService from "@/services/EmployeeService";
import LeaveTypeService from "@/services/LeaveTypeService";
import { empty, fromLeave, leavePayload, duration } from "../leaveFields";

// Leave form-এর choice loading, permission, validation ও persistence পরিচালনা করে।
export default function useLeaveForm(id) {
  const edit = Boolean(id);
  const navigate = useNavigate();
  const savingLock = useRef(false);
  const { user } = useSelector((state) => state.auth);
  const authorization = new AuthorizationService(user || null);
  const can = (permission) =>
    authorization.canRender([permission], user?.permissions || []);
  const [form, setForm] = useState(empty);
  const [employees, setEmployees] = useState([]);
  const [types, setTypes] = useState([]);
  const [original, setOriginal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [loaded, setLoaded] = useState(false);

  // Load employee choices, leave types, and edit data together before enabling the form.
  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoaded(false);
    setError("");

    Promise.all([
      edit
        ? new EmployeeService().getEmpFoundList()
        : new EmployeeFacilityService().getLeaveEmpList(),
      new LeaveTypeService().getAll(),
      edit ? new LeaveService().getOne(id) : Promise.resolve(null),
    ])
      .then(([employeeRows, leaveTypes, leave]) => {
        if (edit && !leave?.id) throw Error("Leave not found");
        if (!active) return;

        setEmployees(
          employeeRows.map((employee) => ({
            value: String(employee.id),
            label: edit
              ? `${employee.first_name || ""} ${employee.last_name || ""} (${employee.emp_id})`
              : `${employee.employeeName} (${employee.empId}) · ${employee.sectorName}`,
            balance: employee.tLeave,
          }))
        );
        setTypes(
          leaveTypes.map((type) => ({
            value: String(type.id),
            label: type.lName,
          }))
        );
        if (leave) {
          setForm(fromLeave(leave));
          setOriginal(leave);
        }
        setLoaded(true);
      })
      .catch((errorResponse) => {
        if (active) {
          setError(
            errorResponse?.response?.data?.message ||
              "Unable to load leave form. Please retry."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, edit, retry]);

  // Keep form updates immutable so React Select and file controls stay in sync.
  const change = (key, input) =>
    setForm((current) => ({ ...current, [key]: input }));

  // Validate the required employee, leave type, dates and reason before saving.
  function validateForm() {
    if (!form.employeeId || !form.leaveTypeId || !duration(form)) {
      setError("Choose an employee, leave type and valid date range.");
      return false;
    }
    if (!form.reason.trim()) {
      setError("Enter a reason for leave.");
      return false;
    }
    return true;
  }

  // Persist the validated leave request exactly once.
  async function submit(event) {
    event.preventDefault();
    if (savingLock.current || !loaded) return;
    if (!validateForm()) return;
    if (!can(edit ? permissions.leave.update : permissions.leave.create))
      return;

    savingLock.current = true;
    setSaving(true);
    setError("");
    try {
      const requestBody = leavePayload(
        {
          ...form,
          override: can(permissions.leave.override) && form.override,
        },
        edit
      );
      const service = new LeaveService();
      if (edit) await service.update(id, requestBody);
      else await service.create(requestBody);
      toast.success(
        edit ? "Leave updated successfully" : "Leave created successfully"
      );
      navigate("/leaves");
    } catch (errorResponse) {
      const validationErrors = errorResponse?.response?.data?.errors;
      setError(
        validationErrors
          ? Object.values(validationErrors).flat().join(" ")
          : errorResponse?.response?.data?.message ||
              "Unable to save leave. Please retry."
      );
    } finally {
      savingLock.current = false;
      setSaving(false);
    }
  }

  // Restore missing option labels for saved values that are absent from current choices.
  const employeeOptions = [...employees];
  const typeOptions = [...types];
  if (
    form.employeeId &&
    !employeeOptions.some((employee) => employee.value === form.employeeId)
  ) {
    employeeOptions.push({
      value: form.employeeId,
      label: original
        ? [
            original.employee?.first_name,
            original.employee?.last_name,
            original.employee?.emp_id,
          ]
            .filter(Boolean)
            .join(" ")
        : form.employeeId,
    });
  }
  if (
    form.leaveTypeId &&
    !typeOptions.some((type) => type.value === form.leaveTypeId)
  ) {
    typeOptions.push({
      value: form.leaveTypeId,
      label: original?.leaveType?.lName || form.leaveTypeId,
    });
  }

  const employee = employeeOptions.find(
    (option) => option.value === form.employeeId
  );
  // Page component-কে প্রয়োজনীয় state ও submit/update actions ফেরত দেয়।
  return {
    edit,
    navigate,
    form,
    original,
    loading,
    saving,
    error,
    setRetry,
    loaded,
    can,
    change,
    submit,
    employeeOptions,
    typeOptions,
    employee,
  };
}
