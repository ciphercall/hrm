import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import PunishmentService from "@/services/PunishmentService";
import EmployeeFacilityService from "@/services/EmployeeFacilityService";
import Icon from "@/components/ui/Icon";
import {
  empty,
  fromPunishment,
  punishmentPayload,
  employeeOption,
  employeeLabel,
  value,
  types,
  validateAmount,
} from "./punishmentFields";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./Punishment.css";
const groups = [
  {
    title: "Employee & punishment",
    description: "Choose the employee, punishment type and date.",
    fields: [
      ["employeeId", "Employee", "select", true],
      ["punishmentType", "Punishment type", "select", true],
      ["date", "Date", "date", true],
    ],
  },
  {
    title: "Amount & offense",
    description: "Enter the punishment amount and offense details.",
    fields: [
      ["punishmentAmount", "Punishment amount", "number"],
      ["offense", "Offense", "textarea"],
    ],
  },
  {
    title: "Review & save",
    description: "Check the punishment details before saving.",
    fields: [],
  },
];
export function PunishmentFormContent({ id }) {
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
  const [employees, setEmployees] = useState([]),
    [choiceError, setChoiceError] = useState(""),
    [choiceRetry, setChoiceRetry] = useState(0);
  useEffect(() => {
    let active = true;
    new EmployeeFacilityService()
      .getLeaveEmpList()
      .then((rows) => {
        if (active) {
          setEmployees((rows || []).map(employeeOption));
          setChoiceError("");
        }
      })
      .catch(() => {
        if (active) setChoiceError("Unable to load employees.");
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
    new PunishmentService()
      .getOne(id)
      .then((row) => {
        if (!row?.id) throw Error();
        if (active) {
          setOriginal(row);
          setForm(fromPunishment(row));
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) setError("Unable to load this punishment. Please retry.");
      })
      .finally(() => {
        if (active) setReading(false);
      });
    return () => {
      active = false;
    };
  }, [id, edit, retry]);
  function change(key, input) {
    setForm((current) => ({ ...current, [key]: input }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }
  function validate() {
    if (!form.employeeId || !form.punishmentType || !form.date) {
      setError("Choose an employee, punishment type and date.");
      return false;
    }
    const message = validateAmount(form);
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
      const service = new PunishmentService(),
        payload = punishmentPayload(form, edit);
      if (edit) await service.update(id, payload);
      else await service.create(payload);
      toast.success(
        edit
          ? "Punishment updated successfully"
          : "Punishment created successfully"
      );
      navigate("/punishments");
    } catch (err) {
      const validation = err?.response?.data?.errors || {};
      setErrors(validation);
      setError(
        err?.response?.data?.message ||
          "Unable to save the punishment. Please retry."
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
  return (
    <div className="employee-form-page">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "Edit punishment" : "Add punishment"}</h1>
          <p>Enter the employee punishment details and review before saving.</p>
        </div>
        <Link className="employee-button back-arrow-button" to="/punishments">
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>
      <div className="employee-form-layout punishment-single-page">
        <section className="employee-form-content">
          <header>
            <h2>Punishment details</h2>
            <p>Enter the employee, punishment and offense details.</p>
          </header>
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
          {choiceError && (
            <div role="alert" className="employee-error">
              {choiceError}
              <button
                type="button"
                onClick={() => setChoiceRetry((current) => current + 1)}
              >
                Retry employees
              </button>
            </div>
          )}
          {reading ? (
            <div role="status" className="employee-form-skeleton">
              Loading punishment…
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} />
              ))}
            </div>
          ) : (
            <form onSubmit={submit}>
              <fieldset disabled={saving || !loaded}>
                {groups
                  .filter((group) => group.fields.length > 0)
                  .map((group) => (
                    <section
                      className="punishment-form-section"
                      key={group.title}
                    >
                      <h3>{group.title}</h3>
                      <div className="employee-form-fields">
                        {group.fields.map(([key, label, type, required]) => {
                          const props = {
                            id: `punishment-${key}`,
                            value: form[key],
                            required: !!required,
                            onChange: (event) =>
                              change(key, event.target.value),
                            "aria-invalid": !!errors[key],
                          };
                          return (
                            <div
                              key={key}
                              className={`employee-form-field ${type === "textarea" ? "wide" : ""}`}
                            >
                              <label htmlFor={props.id}>
                                {label}
                                {required ? " *" : ""}
                              </label>
                              {type === "select" ? (
                                <SearchableNativeSelect {...props}>
                                  <option value="">
                                    {key === "employeeId"
                                      ? "Select employee"
                                      : "Select punishment type"}
                                  </option>
                                  {(key === "employeeId"
                                    ? employeeOptions
                                    : types
                                  ).map((option) => (
                                    <option
                                      key={option.value}
                                      value={option.value}
                                    >
                                      {option.label}
                                    </option>
                                  ))}
                                </SearchableNativeSelect>
                              ) : type === "textarea" ? (
                                <textarea
                                  placeholder={getInputPlaceholder({
                                    label: [label, required ? " *" : ""],
                                    type: "textarea",
                                  })}
                                  {...props}
                                  rows={4}
                                />
                              ) : (
                                <input
                                  placeholder={getInputPlaceholder({
                                    label: [label, required ? " *" : ""],
                                    type: type,
                                  })}
                                  {...props}
                                  type={type}
                                  min={type === "number" ? 0 : undefined}
                                  step={type === "number" ? "0.01" : undefined}
                                />
                              )}{" "}
                              {errors[key] && (
                                <p className="employee-field-error">
                                  {Array.isArray(errors[key])
                                    ? errors[key][0]
                                    : errors[key]}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                <footer className="employee-form-footer">
                  <span>
                    Use Money for financial penalties and Others for other
                    actions.
                  </span>
                  <button type="submit" className="employee-button primary">
                    {saving
                      ? "Saving…"
                      : edit
                        ? "Update punishment"
                        : "Create punishment"}
                  </button>
                </footer>
              </fieldset>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
export default function PunishmentForm() {
  const { id } = useParams();
  return <PunishmentFormContent key={id || "create"} id={id} />;
}
