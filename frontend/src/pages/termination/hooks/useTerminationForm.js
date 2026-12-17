import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import TerminationService from "@/services/TerminationService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import EmployeeService from "@/services/EmployeeService";
import {
  empty,
  fromTermination,
  terminationPayload,
  employeeLabel,
  sectorName,
  types,
  validateTermination,
} from "../terminationFields";
import { groups } from "../terminationFormConfig";

// Termination form-এর employee/sector choices, edit load ও save validation সামলায়।
export default function useTerminationForm(id) {
  const edit = !!id,
    navigate = useNavigate(),
    running = useRef(false);
  const [form, setForm] = useState(empty),
    [original, setOriginal] = useState(null),
    [reading, setReading] = useState(edit),
    [loaded, setLoaded] = useState(!edit),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [errors, setErrors] = useState({}),
    [retry, setRetry] = useState(0);
  const [attachment, setAttachment] = useState(null),
    [sectors, setSectors] = useState([]),
    [employees, setEmployees] = useState([]),
    [choiceError, setChoiceError] = useState(""),
    [choiceRetry, setChoiceRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setChoiceError("");
    Promise.allSettled([
      new EmployeeService().getEmpList(),
      new SectorService().getSecList(),
    ]).then((results) => {
      if (!active) return;
      if (results[0].status === "fulfilled")
        setEmployees(
          (results[0].value || []).map((row) => ({
            value: String(row.id),
            label: employeeLabel({ employee: row }),
            sectorId: String(row.sectorId ?? row.sector?.id ?? ""),
          }))
        );
      if (results[1].status === "fulfilled")
        setSectors(
          (results[1].value || []).map((row) => ({
            value: String(row.id),
            label: sectorLabel(row),
            code: row.sectorCode,
          }))
        );
      if (results.some((result) => result.status === "rejected"))
        setChoiceError("Unable to load employees or sectors.");
    });
    return () => {
      active = false;
    };
  }, [choiceRetry]);
  useEffect(() => {
    if (!edit) return;
    let active = true;
    setReading(true);
    setLoaded(false);
    setError("");
    new TerminationService()
      .getOne(id)
      .then((row) => {
        if (!row?.id) throw Error();
        if (active) {
          setOriginal(row);
          setForm(fromTermination(row));
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) setError("Unable to load this termination. Please retry.");
      })
      .finally(() => {
        if (active) setReading(false);
      });
    return () => {
      active = false;
    };
  }, [id, edit, retry]);
  function change(key, input) {
    setForm((current) => ({
      ...current,
      [key]: input,
      ...(key === "employeeId"
        ? {
            sectorId:
              employees.find((row) => row.value === input)?.sectorId || "",
          }
        : {}),
    }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }
  function validate() {
    const message = validateTermination(form);
    if (message) {
      setError(message);
      return false;
    }
    return true;
  }
  async function submit(event) {
    event.preventDefault();
    if (running.current || !loaded) return;
    if (!validate()) return;
    running.current = true;
    setSaving(true);
    setError("");
    setErrors({});
    try {
      const service = new TerminationService(),
        payload = terminationPayload(form, edit, attachment);
      if (edit) await service.update(id, payload);
      else await service.create(payload);
      toast.success(
        edit
          ? "Termination updated successfully"
          : "Termination created successfully"
      );
      navigate("/termination");
    } catch (err) {
      const validation = err?.response?.data?.errors || {};
      setErrors(validation);
      setError(
        err?.response?.data?.message ||
          "Unable to save the termination. Please retry."
      );
    } finally {
      running.current = false;
      setSaving(false);
    }
  }
  const employeeOptions = [...employees];
  if (
    form.employeeId &&
    !employeeOptions.some((row) => row.value === form.employeeId)
  )
    employeeOptions.push({
      value: form.employeeId,
      label: original
        ? employeeLabel(original)
        : "Employee #" + form.employeeId,
    });
  const sectorOptions = [...sectors];
  if (
    form.sectorId &&
    !sectorOptions.some((row) => row.value === form.sectorId)
  )
    sectorOptions.push({
      value: form.sectorId,
      label: original ? sectorName(original) : "Sector #" + form.sectorId,
    });
  const typeOptions = [...types];
  if (
    form.terminationType &&
    !typeOptions.some((row) => row.value === form.terminationType)
  )
    typeOptions.push({
      value: form.terminationType,
      label: form.terminationType,
    });
  // Form UI-কে state ও user actions-এর callbacks দেয়।
  return {
    edit,
    navigate,
    form,
    setForm,
    original,
    reading,
    loaded,
    saving,
    error,
    setRetry,
    errors,
    setErrors,
    attachment,
    setAttachment,
    sectors,
    employees,
    choiceError,
    setChoiceRetry,
    employeeOptions,
    sectorOptions,
    typeOptions,
    change,
    submit,
  };
}
