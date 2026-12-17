import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import BankListService from "@/services/BankListService";
import EmployeeService from "@/services/EmployeeService";
import Icon from "@/components/ui/Icon";
import { empty, fromBank, bankPayload, employeeLabel } from "./bankFields";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./BankList.css";
const groups = [
  {
    title: "Employee & bank",
    description: "Choose the employee and enter bank and branch information.",
    fields: [
      ["employeeId", "Employee", "select", true],
      ["bankName", "Bank name", "text", true],
      ["bankBranch", "Bank branch", "text", true],
    ],
  },
  {
    title: "Account information",
    description:
      "Enter the account holder, account number and routing details.",
    fields: [
      ["accountHolder", "Account holder", "text", true],
      ["accountNo", "Account number", "text", true],
      ["routingNo", "Routing number", "text"],
      ["note", "Note", "textarea"],
    ],
  },
];
export function BankListFormContent({ id }) {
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
    new EmployeeService()
      .getEmpList()
      .then((rows) => {
        if (active) {
          setEmployees(
            (rows || []).map((row) => ({
              value: String(row.id),
              label: employeeLabel({ employee: row }),
            }))
          );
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
    new BankListService()
      .getOne(id)
      .then((row) => {
        if (!row?.id) throw Error();
        if (active) {
          setOriginal(row);
          setForm(fromBank(row));
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) setError("Unable to load this bank account. Please retry.");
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
    if (!form.employeeId || !form.bankName.trim() || !form.bankBranch.trim()) {
      setError("Choose an employee and enter bank name and branch.");
      return false;
    }
    if (!form.accountHolder.trim() || !form.accountNo.trim()) {
      setError("Enter the account holder and account number.");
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
      const service = new BankListService(),
        payload = bankPayload(form, edit);
      if (edit) await service.update(id, payload);
      else await service.create(payload);
      toast.success(
        edit
          ? "Bank account updated successfully"
          : "Bank account created successfully"
      );
      navigate("/banklist");
    } catch (err) {
      const validation = err?.response?.data?.errors || {};
      setErrors(validation);
      setError(
        err?.response?.data?.message ||
          "Unable to save the bank account. Please retry."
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
    <div className="employee-form-page bank-form-page">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "Edit bank account" : "Add bank account"}</h1>
          <p>Enter the employee and bank account information.</p>
        </div>
        <Link className="employee-button back-arrow-button" to="/banklist">
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>
      <section className="employee-form-content bank-form-card">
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
            Loading bank account…
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} />
            ))}
          </div>
        ) : (
          <form className="bank-form-flat" onSubmit={submit}>
            <fieldset disabled={saving || !loaded}>
              {groups.slice(0, 2).map((group) => (
                <section className="bank-form-section" key={group.title}>
                  <header>
                    <h2>{group.title}</h2>
                    <p>{group.description}</p>
                  </header>
                  <div className="employee-form-fields">
                    {group.fields.map(([key, label, type, required]) => {
                      const props = {
                        id: `bank-${key}`,
                        value: form[key],
                        required: !!required,
                        onChange: (event) => change(key, event.target.value),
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
                              <option value="">Select employee</option>
                              {employeeOptions.map((option) => (
                                <option key={option.value} value={option.value}>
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
              <footer className="employee-form-footer bank-form-footer">
                <span>
                  Account and routing numbers keep their leading zeros.
                </span>
                <button type="submit" className="employee-button primary">
                  {saving
                    ? "Saving…"
                    : edit
                      ? "Update bank account"
                      : "Create bank account"}
                  <Icon icon="heroicons:arrow-right" />
                </button>
              </footer>
            </fieldset>
          </form>
        )}
      </section>
    </div>
  );
}
export default function BankListForm() {
  const { id } = useParams();
  return <BankListFormContent key={id || "create"} id={id} />;
}
