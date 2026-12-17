import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ReactSelect from "react-select";
import { toast } from "react-toastify";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import NewLeaveAdjustmentService from "@/services/NewLeaveAdjustmentService";
import {
  empty,
  fromAdjustment,
  adjustmentPayload,
  validateForm,
} from "./adjustmentFields";
import { loadAdjustmentOptions } from "./adjustmentOptions";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./NewLeaveAdjustment.css";
const fields = [
  ["employeeId", "Employee", "employees"],
  ["newLeaveYearId", "Leave year", "years"],
  ["newLeaveTypeId", "Leave type", "types"],
  ["adjustmentDays", "Adjustment days", "number"],
  ["reason", "Reason", "textarea"],
];
export default function NewLeaveAdjustmentFormPage() {
  const { id } = useParams();
  return <Form key={id || "create"} id={id} />;
}
function Form({ id }) {
  const navigate = useNavigate(),
    running = useRef(false),
    edit = !!id;
  const [form, setForm] = useState(empty),
    [original, setOriginal] = useState(null),
    [options, setOptions] = useState({}),
    [loading, setLoading] = useState(true),
    [loaded, setLoaded] = useState(false),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0),
    [choiceError, setChoiceError] = useState(""),
    [choiceRetry, setChoiceRetry] = useState(0);
  useEffect(() => {
    let active = true;
    loadAdjustmentOptions().then((result) => {
      if (active) {
        setOptions((current) => ({ ...current, ...result.options }));
        setChoiceError(result.error);
      }
    });
    return () => {
      active = false;
    };
  }, [choiceRetry]);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoaded(false);
    setError("");
    (edit ? new NewLeaveAdjustmentService().getOne(id) : Promise.resolve(null))
      .then((row) => {
        if (edit && !row?.id) throw Error("Adjustment not found.");
        if (active) {
          if (row) {
            setOriginal(row);
            setForm(fromAdjustment(row));
          }
          setLoaded(true);
        }
      })
      .catch((cause) => {
        if (active)
          setError(
            cause?.response?.data?.message ||
              "Unable to load the adjustment. Please retry."
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, edit, retry]);
  const allOptions = options;
  function fieldOptions(key, type) {
    const list = [...(allOptions[type] || [])];
    if (
      form[key] !== "" &&
      !list.some((option) => String(option.value) === String(form[key]))
    ) {
      const relation = original?.[key.replace(/Id$/, "")];
      list.push({
        value: String(form[key]),
        label:
          key === "employeeId"
            ? [relation?.emp_id, relation?.first_name, relation?.last_name]
                .filter(Boolean)
                .join(" ") || String(form[key])
            : relation?.year || relation?.leaveName || String(form[key]),
      });
    }
    return list;
  }
  function check() {
    const message = validateForm(form);
    if (message) {
      setError(message);
      return false;
    }
    return true;
  }
  async function submit(event) {
    event.preventDefault();
    if (running.current || !loaded) return;
    if (!check()) return;
    running.current = true;
    setSaving(true);
    setError("");
    try {
      const service = new NewLeaveAdjustmentService(),
        payload = adjustmentPayload(form, edit);
      if (edit) await service.update(id, payload);
      else await service.create(payload);
      toast.success(
        edit ? "Leave adjustment updated" : "Leave adjustment created"
      );
      navigate("/new-leave-adjustments");
    } catch (cause) {
      setError(
        Object.values(cause?.response?.data?.errors || {})
          .flat()
          .join(" ") ||
          cause?.response?.data?.message ||
          "Unable to save adjustment. Please retry."
      );
    } finally {
      running.current = false;
      setSaving(false);
    }
  }
  return (
    <div className="employee-form-page adjustment-form">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "EDIT LEAVE ADJUSTMENT" : "ADD LEAVE ADJUSTMENT"}</h1>
          <p>Enter the employee, leave period and adjustment details.</p>
        </div>
        <Link
          className="employee-button back-arrow-button"
          to="/new-leave-adjustments"
        >
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>
      <section className="employee-form-content adjustment-form-content">
        <header>
          <h2>Employee, leave and adjustment details</h2>
        </header>
        {error && (
          <div role="alert" className="employee-error">
            {error}
            {!loaded && (
              <button onClick={() => setRetry((n) => n + 1)}>Retry</button>
            )}
          </div>
        )}
        {choiceError && (
          <div role="alert" className="employee-error">
            {choiceError}
            <button onClick={() => setChoiceRetry((n) => n + 1)}>
              Retry choices
            </button>
          </div>
        )}
        {loading ? (
          <div role="status" className="employee-form-skeleton">
            Loading adjustment…
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} />
            ))}
          </div>
        ) : (
          <Renderer
            permissions={[
              edit
                ? permissions.newLeaveAdjustment.update
                : permissions.newLeaveAdjustment.create,
            ]}
          >
            <form onSubmit={submit}>
              <fieldset disabled={saving || !loaded}>
                <div className="employee-form-fields adjustment-scope-grid">
                  {fields.map(([key, label, type]) => {
                    const select = ![
                        "number",
                        "integer",
                        "date",
                        "textarea",
                      ].includes(type),
                      list = select ? fieldOptions(key, type) : [];
                    return (
                      <div
                        key={key}
                        className={`employee-form-field${type === "textarea" ? " adjustment-reason-field" : ""}`}
                      >
                        <label htmlFor={`adjustment-${key}`}>
                          {label}
                          {key === "newLeaveTypeId" ? " *" : ""}
                        </label>
                        {type === "textarea" ? (
                          <textarea
                            placeholder={getInputPlaceholder({
                              label: [
                                label,
                                key === "newLeaveTypeId" ? " *" : "",
                              ],
                              id: `adjustment-${key}`,
                              type: "textarea",
                            })}
                            id={`adjustment-${key}`}
                            rows={4}
                            value={form[key]}
                            onChange={(event) =>
                              setForm((current) => ({
                                ...current,
                                [key]: event.target.value,
                              }))
                            }
                          />
                        ) : select ? (
                          <ReactSelect
                            inputId={`adjustment-${key}`}
                            className="react-select"
                            classNamePrefix="select"
                            options={list}
                            value={
                              list.find(
                                (option) =>
                                  String(option.value) === String(form[key])
                              ) || null
                            }
                            isSearchable
                            isClearable={
                              type !== "binary" &&
                              type !== "scopes" &&
                              type !== "accruals"
                            }
                            isDisabled={saving}
                            onChange={(option) =>
                              setForm((current) => ({
                                ...current,
                                [key]: option?.value ?? "",
                              }))
                            }
                          />
                        ) : (
                          <input
                            placeholder={getInputPlaceholder({
                              label: [
                                label,
                                key === "newLeaveTypeId" ? " *" : "",
                              ],
                              id: `adjustment-${key}`,
                              type: type === "date" ? "date" : "number",
                            })}
                            id={`adjustment-${key}`}
                            value={form[key]}
                            type={type === "date" ? "date" : "number"}
                            min={undefined}
                            step={type === "integer" ? 1 : "any"}
                            onChange={(event) =>
                              setForm((current) => ({
                                ...current,
                                [key]: event.target.value,
                              }))
                            }
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
                <footer className="employee-form-footer">
                  <button className="employee-button primary" type="submit">
                    {saving
                      ? "Saving…"
                      : edit
                        ? "Update adjustment"
                        : "Create adjustment"}
                  </button>
                </footer>
              </fieldset>
            </form>
          </Renderer>
        )}
      </section>
    </div>
  );
}
