import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import EmployeeTransferService from "@/services/EmployeeTransferService";
import EmployeeFacilityService from "@/services/EmployeeFacilityService";
import EmployeeService from "@/services/EmployeeService";
import CompanyService from "@/services/CompanyService";
import DepartmentService from "@/services/DepartmentService";
import DesignationService from "@/services/DesignationService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import ShiftService from "@/services/ShiftService";
import { groups, emptyTransferForm } from "./config/transferForm";
import TransferFormHeader from "./components/TransferFormHeader";
import TransferCurrentAssignment from "./components/TransferCurrentAssignment";
import TransferFormFields from "./components/TransferFormFields";
import TransferFormFooter from "./components/TransferFormFooter";
import {
  assignmentFields,
  employeeName,
  relationName,
  transferPayload,
} from "./transferFields";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./EmployeeTransfer.css";
export function TransferForm({ id }) {
  const edit = Boolean(id),
    navigate = useNavigate(),
    submitting = useRef(false),
    originalEmployee = useRef("");
  const [form, setForm] = useState(emptyTransferForm),
    [saving, setSaving] = useState(false),
    [reading, setReading] = useState(edit),
    [loaded, setLoaded] = useState(!edit),
    [error, setError] = useState(""),
    [errors, setErrors] = useState({}),
    [retry, setRetry] = useState(0);
  const [choices, setChoices] = useState({}),
    [fallback, setFallback] = useState({}),
    [optionsError, setOptionsError] = useState(""),
    [optionsRetry, setOptionsRetry] = useState(0);
  const [facility, setFacility] = useState({
      employeeId: "",
      loading: false,
      row: null,
      error: "",
    }),
    [facilityRetry, setFacilityRetry] = useState(0);
  // Form-এর dropdown-গুলোর জন্য একই সময়ে employee ও setup data আনে।
  useEffect(() => {
    let active = true;
    const requests = [
      [
        "employeeId",
        new EmployeeService().getEmpList(),
        (row) =>
          `${[row.first_name, row.last_name].filter(Boolean).join(" ")} (${row.emp_id || row.id})`,
      ],
      ["companyId", new CompanyService().getAll(), (row) => row.nameEn],
      ["departmentId", new DepartmentService().getAll(), (row) => row.name],
      [
        "designationId",
        new DesignationService().getAll(),
        (row) => [row.name, row.department?.name].filter(Boolean).join(" · "),
      ],
      ["sectorId", new SectorService().getAll(), (row) => sectorLabel(row)],
      [
        "shiftId",
        new ShiftService().getAll(),
        (row) =>
          [row.shiftName, sectorLabel(row.sector)].filter(Boolean).join(" · "),
      ],
    ];
    Promise.allSettled(requests.map((request) => request[1])).then(
      (results) => {
        if (!active) return;
        setChoices((current) => {
          const next = { ...current };
          results.forEach((result, i) => {
            if (result.status === "fulfilled")
              next[requests[i][0]] = (result.value || []).map((row) => ({
                value: String(row.id),
                label: requests[i][2](row),
                parent: String(
                  i === 3
                    ? (row.department?.id ?? row.departmentId ?? "")
                    : i === 5
                      ? (row.sector?.id ?? row.sectorId ?? "")
                      : ""
                ),
              }));
          });
          return next;
        });
        setOptionsError(
          results.some((result) => result.status === "rejected")
            ? "Some choices could not be loaded."
            : ""
        );
      }
    );
    return () => {
      active = false;
    };
  }, [optionsRetry]);
  // Edit route-এ transfer record নিয়ে form state ও fallback option পূরণ করে।
  useEffect(() => {
    if (!edit) return;
    let active = true;
    setReading(true);
    setLoaded(false);
    setError("");
    new EmployeeTransferService()
      .getOne(id)
      .then((row) => {
        if (!row) throw Error();
        if (!active) return;
        const next = emptyTransferForm();
        Object.keys(next).forEach((key) => {
          next[key] = row[key] ?? "";
        });
        Object.assign(next, assignmentFields(row));
        next.employeeId = String(row.employeeId ?? row.employee?.id ?? "");
        next.transferDate = String(row.transferDate || "").slice(0, 10);
        originalEmployee.current = next.employeeId;
        const options = {
          employeeId: { value: next.employeeId, label: employeeName(row) },
        };
        for (const key of [
          "company",
          "department",
          "designation",
          "sector",
          "shift",
        ])
          if (next[key + "Id"])
            options[key + "Id"] = {
              value: next[key + "Id"],
              label: relationName(row, key) || next[key + "Id"],
            };
        setForm(next);
        setFallback(options);
        setLoaded(true);
      })
      .catch(() => {
        if (active) setError("Unable to load this transfer. Please retry.");
      })
      .finally(() => {
        if (active) setReading(false);
      });
    return () => {
      active = false;
    };
  }, [id, edit, retry]);
  // Employee বদলালে তার অনুমোদিত current assignment এনে destination prefill করে।
  useEffect(() => {
    if (!loaded || !form.employeeId) {
      setFacility({ employeeId: "", loading: false, row: null, error: "" });
      return;
    }
    let active = true;
    const employeeId = form.employeeId;
    setFacility({ employeeId, loading: true, row: null, error: "" });
    new EmployeeFacilityService()
      .getFacWithEmpId(employeeId)
      .then((result) => {
        if (!active) return;
        const row = Array.isArray(result)
          ? result.find(
              (item) => String(item.status).toLowerCase() === "approved"
            ) ||
            result[0] ||
            null
          : result;
        setFacility({ employeeId, loading: false, row, error: "" });
        if (row && (!edit || employeeId !== originalEmployee.current)) {
          const assignment = assignmentFields(row),
            options = {};
          for (const key of [
            "company",
            "department",
            "designation",
            "sector",
            "shift",
          ])
            if (assignment[key + "Id"])
              options[key + "Id"] = {
                value: assignment[key + "Id"],
                label: relationName(row, key) || assignment[key + "Id"],
              };
          setForm((current) =>
            current.employeeId === employeeId
              ? { ...current, ...assignment }
              : current
          );
          setFallback((current) => ({ ...current, ...options }));
        }
      })
      .catch(() => {
        if (active)
          setFacility({
            employeeId,
            loading: false,
            row: null,
            error: "Unable to load current assignment. Please retry.",
          });
      });
    return () => {
      active = false;
    };
  }, [form.employeeId, loaded, edit, facilityRetry]);
  const assignmentRequired =
    !edit || form.employeeId !== originalEmployee.current;
  const assignmentBlocked =
    assignmentRequired &&
    (facility.employeeId !== form.employeeId ||
      facility.loading ||
      !!facility.error);
  // Dependent field বদলালে আগের employee/department/sector-এর অসমর্থিত মান মুছে দেয়।
  function change(key, input) {
    if (String(form[key] ?? "") === String(input)) return;
    if (key === "employeeId") originalEmployee.current = "";
    setForm((current) => ({
      ...current,
      [key]: input,
      ...(key === "employeeId" ? assignmentFields() : {}),
      ...(key === "departmentId" ? { designationId: "" } : {}),
      ...(key === "sectorId" ? { shiftId: "" } : {}),
    }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    if (key === "employeeId") setFallback({});
  }
  // ধাপ এগোনো, required field যাচাই এবং create/update request সামলায়।
  async function submit(event) {
    event.preventDefault();
    if (submitting.current || !loaded) return;
    if (assignmentBlocked) {
      setError("Wait for current assignment to load, or retry if it failed.");
      return;
    }
    // সব required field একই পৃষ্ঠায় যাচাই করে।
    const invalid = groups.findIndex((group) =>
      group.fields.some(
        ([key, , , required]) =>
          required && String(form[key] ?? "").trim() === ""
      )
    );
    if (invalid >= 0) {
      setError("Complete the required fields before saving.");
      return;
    }
    submitting.current = true;
    setSaving(true);
    setError("");
    setErrors({});
    try {
      const service = new EmployeeTransferService(),
        payload = transferPayload(form, edit);
      if (edit) await service.update(id, payload);
      else await service.create(payload);
      toast.success(
        edit ? "Transfer updated successfully" : "Transfer created successfully"
      );
      navigate("/employee-transfers");
    } catch (err) {
      const validation = err?.response?.data?.errors || {};
      setErrors(validation);
      setError(
        err?.response?.data?.message ||
          "Unable to save the transfer. Please retry."
      );
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }
  return (
    <div className="employee-form-page transfer-single-page">
      <TransferFormHeader edit={edit} />
      <div className="employee-form-layout">
        <section className="employee-form-content">
          {error && (
            <div role="alert" className="employee-error">
              {error}
              {edit && !loaded && (
                <button
                  type="button"
                  onClick={() => setRetry((current) => current + 1)}
                >
                  Retry
                </button>
              )}
            </div>
          )}
          {optionsError && (
            <div role="alert" className="employee-error">
              {optionsError}
              <button
                type="button"
                onClick={() => setOptionsRetry((current) => current + 1)}
              >
                Retry choices
              </button>
            </div>
          )}
          {reading ? (
            <div className="employee-form-skeleton" role="status">
              Loading transfer information…
              {Array.from({ length: 6 }, (_, i) => (
                <span key={i} />
              ))}
            </div>
          ) : (
            <form onSubmit={submit}>
              <fieldset disabled={saving || !loaded}>
                {form.employeeId && (
                  <TransferCurrentAssignment
                    facility={facility}
                    employeeId={form.employeeId}
                    onRetry={() => setFacilityRetry((current) => current + 1)}
                  />
                )}
                <TransferFormFields
                  fields={groups.flatMap((group) => group.fields)}
                  form={form}
                  errors={errors}
                  choices={choices}
                  fallback={fallback}
                  onChange={change}
                />
                <TransferFormFooter
                  saving={saving}
                  edit={edit}
                  blocked={assignmentBlocked}
                />
              </fieldset>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
export default function EmployeeTransferForm() {
  const { id } = useParams();
  return <TransferForm key={id || "create"} id={id} />;
}
