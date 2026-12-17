import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ReactSelect from "react-select";
import { toast } from "react-toastify";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import LeaveTypeService from "@/services/LeaveTypeService";
import { empty, fromType, typePayload, validateForm } from "./leaveTypeFields";
import { loadTypeOptions } from "./leaveTypeOptions";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./LeaveType.css";
const fields = [
  ["companyId", "Company", "companies"],
  ["lName", "Leave name", "text"],
  ["code", "Code", "text"],
  ["days", "Leave days", "number"],
  ["isPaid", "Paid leave", "binary"],
  ["resetYearly", "Reset yearly", "binary"],
  ["allowNegative", "Allow negative", "binary"],
  ["description", "Description", "textarea"],
];
export default function LeaveTypeFormPage() {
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
    loadTypeOptions().then((result) => {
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
    (edit ? new LeaveTypeService().getOne(id) : Promise.resolve(null))
      .then((row) => {
        if (edit && !row?.id) throw Error("Leave type not found.");
        if (active) {
          if (row) {
            setOriginal(row);
            setForm(fromType(row));
          }
          setLoaded(true);
        }
      })
      .catch((cause) => {
        if (active)
          setError(
            cause?.response?.data?.message ||
              "Unable to load the leave type. Please retry."
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, edit, retry]);
  const allOptions = {
    ...options,
    binary: [
      { value: "true", label: "Yes" },
      { value: "false", label: "No" },
    ],
  };
  function fieldOptions(key, type) {
    const list = [...(allOptions[type] || [])];
    if (
      form[key] !== "" &&
      !list.some((option) => String(option.value) === String(form[key]))
    ) {
      const relation = original?.[key.replace(/Id$/, "")];
      list.push({
        value: String(form[key]),
        label: relation?.nameEn || relation?.name || String(form[key]),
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
      const service = new LeaveTypeService(),
        payload = typePayload(form, edit);
      if (edit) await service.update(id, payload);
      else await service.create(payload);
      toast.success(edit ? "Leave type updated" : "Leave type created");
      navigate("/leave-types");
    } catch (cause) {
      setError(
        Object.values(cause?.response?.data?.errors || {})
          .flat()
          .join(" ") ||
          cause?.response?.data?.message ||
          "Unable to save leave type. Please retry."
      );
    } finally {
      running.current = false;
      setSaving(false);
    }
  }
  return (
    <div className="employee-form-page leave-type-form">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "EDIT LEAVE TYPE" : "ADD LEAVE TYPE"}</h1>
          <p>Configure leave entitlement, rules and description.</p>
        </div>
        <Link className="employee-button back-arrow-button" to="/leave-types">
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>
      <section className="employee-form-content leave-type-form-content">
        <header>
          <h2>Leave type details and rules</h2>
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
            Loading leave-type…
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} />
            ))}
          </div>
        ) : (
          <Renderer
            permissions={[
              edit
                ? permissions.leaveType.update
                : permissions.leaveType.create,
            ]}
          >
            <form onSubmit={submit}>
              <fieldset disabled={saving || !loaded}>
                <div className="employee-form-fields">
                  {fields.map(([key, label, type]) => {
                    const select = ![
                        "number",
                        "integer",
                        "date",
                        "textarea",
                        "text",
                      ].includes(type),
                      list = select ? fieldOptions(key, type) : [];
                    return (
                      <div
                        key={key}
                        className={`employee-form-field${type === "textarea" ? " leave-type-description-field" : ""}`}
                      >
                        <label htmlFor={`leave-type-${key}`}>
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
                              id: `leave-type-${key}`,
                              type: "textarea",
                            })}
                            id={`leave-type-${key}`}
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
                            inputId={`leave-type-${key}`}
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
                                [key]:
                                  type === "binary"
                                    ? option?.value === "true"
                                    : (option?.value ?? ""),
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
                              id: `leave-type-${key}`,
                              type:
                                type === "text"
                                  ? "text"
                                  : type === "date"
                                    ? "date"
                                    : "number",
                            })}
                            id={`leave-type-${key}`}
                            value={form[key]}
                            type={
                              type === "text"
                                ? "text"
                                : type === "date"
                                  ? "date"
                                  : "number"
                            }
                            min={type === "number" ? 0 : undefined}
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
                        ? "Update leave type"
                        : "Create leave type"}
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
