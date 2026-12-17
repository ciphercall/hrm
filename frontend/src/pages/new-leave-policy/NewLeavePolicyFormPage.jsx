import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import ReactSelect from "react-select";
import { toast } from "react-toastify";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import NewLeavePolicyService from "@/services/NewLeavePolicyService";
import {
  empty,
  fromPolicy,
  policyPayload,
  validate,
  groups,
  scopes,
  accruals,
  binary,
  value,
} from "./policyFields";
import { loadPolicyOptions } from "./policyOptions";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./NewLeavePolicy.css";
export default function NewLeavePolicyFormPage() {
  const [params] = useSearchParams();
  return <Form key={params.get("id") || "create"} id={params.get("id")} />;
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
    loadPolicyOptions().then((result) => {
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
    (edit ? new NewLeavePolicyService().getOne(id) : Promise.resolve(null))
      .then((row) => {
        if (edit && !row?.id) throw Error("Policy not found.");
        if (active) {
          if (row) {
            setOriginal(row);
            setForm(fromPolicy(row));
          }
          setLoaded(true);
        }
      })
      .catch((cause) => {
        if (active)
          setError(
            cause?.response?.data?.message ||
              "Unable to load the policy. Please retry."
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, edit, retry]);
  const allOptions = { ...options, scopes, accruals, binary };
  function fieldOptions(key, type) {
    const list = [...(allOptions[type] || [])];
    if (
      form[key] !== "" &&
      !list.some((option) => String(option.value) === String(form[key]))
    ) {
      const relation =
        key === "newLeaveTypeId"
          ? original?.LeaveType || original?.leaveType || original?.newLeaveType
          : original?.[key.replace(/Id$/, "")];
      list.push({
        value: String(form[key]),
        label:
          relation?.lName ||
          relation?.leaveName ||
          relation?.nameEn ||
          relation?.name ||
          String(form[key]),
      });
    }
    return list;
  }
  function check() {
    const message = validate(form);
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
      const service = new NewLeavePolicyService(),
        payload = policyPayload(form);
      if (edit) await service.update(id, payload);
      else await service.create(payload);
      toast.success(edit ? "Leave policy updated" : "Leave policy created");
      navigate("/new-leave-policies");
    } catch (cause) {
      setError(
        Object.values(cause?.response?.data?.errors || {})
          .flat()
          .join(" ") ||
          cause?.response?.data?.message ||
          "Unable to save policy. Please retry."
      );
    } finally {
      running.current = false;
      setSaving(false);
    }
  }
  return (
    <div className="employee-form-page policy-form-page">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "EDIT LEAVE POLICY" : "ADD LEAVE POLICY"}</h1>
          <p>Configure scope and entitlement, then review before saving.</p>
        </div>
        <Link
          className="employee-button back-arrow-button"
          to="/new-leave-policies"
        >
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>
      <div className="employee-form-layout employee-form-flat">
        <section className="employee-form-content">
          <header>
            <h2>Leave policy details</h2>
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
              Loading policy…
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} />
              ))}
            </div>
          ) : (
            <Renderer
              permissions={[
                edit
                  ? permissions.newLeavePolicy.update
                  : permissions.newLeavePolicy.create,
              ]}
            >
              <form onSubmit={submit}>
                <fieldset disabled={saving || !loaded}>
                  <div className="employee-form-fields">
                    {groups
                      .slice(0, 2)
                      .flatMap((group) => group.fields)
                      .map(([key, label, type]) => {
                        const select = !["number", "integer", "date"].includes(
                            type
                          ),
                          list = select ? fieldOptions(key, type) : [];
                        return (
                          <div key={key} className="employee-form-field">
                            <label htmlFor={`policy-${key}`}>
                              {label}
                              {key === "newLeaveTypeId" ? " *" : ""}
                            </label>
                            {select ? (
                              <ReactSelect
                                inputId={`policy-${key}`}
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
                                  id: `policy-${key}`,
                                  type: type === "date" ? "date" : "number",
                                })}
                                id={`policy-${key}`}
                                value={form[key]}
                                type={type === "date" ? "date" : "number"}
                                min={
                                  type === "date"
                                    ? key === "effectiveTo"
                                      ? form.effectiveFrom
                                      : undefined
                                    : 0
                                }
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
                          ? "Update policy"
                          : "Create policy"}
                    </button>
                  </footer>
                </fieldset>
              </form>
            </Renderer>
          )}
        </section>
      </div>
    </div>
  );
}
