import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ReactSelect from "react-select";
import { toast } from "react-toastify";
import Icon from "@/components/ui/Icon";
import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import LoanService from "@/services/LoanService";
import EmployeeService from "@/services/EmployeeService";
import {
  empty,
  types,
  installments,
  installment,
  validate,
  payload,
  employeeName,
} from "./loanFields";
import "./Loan.css";

const fieldGroups = [
  [
    ["employeeId", "Employee"],
    ["loanType", "Transaction type"],
    ["loanAddDate", "Loan date"],
    ["deadlineDate", "Deadline"],
    ["installmentType", "Installment type"],
  ],
  [
    ["amount", "Amount"],
    ["interestPercentage", "Interest (%)"],
    ["installmentCount", "Installment count"],
    ["installmentAmount", "Installment amount"],
    ["note", "Note"],
  ],
];

/** Renders one select, note, or numeric/date field in the loan form. */
function LoanFormField({
  fieldKey,
  label,
  form,
  update,
  choices,
  saving,
}) {
  let options = choices[fieldKey] || [];

  // Keep an existing API value selectable even if it is missing from fresh options.
  if (
    form[fieldKey] &&
    choices[fieldKey] &&
    !options.some((option) => String(option.value) === String(form[fieldKey]))
  ) {
    options = [
      ...options,
      { value: form[fieldKey], label: String(form[fieldKey]) },
    ];
  }

  let fieldControl;
  if (choices[fieldKey]) {
    fieldControl = (
      <ReactSelect
        inputId={`loan-${fieldKey}`}
        className="react-select"
        classNamePrefix="select"
        options={options}
        value={
          options.find(
            (option) => String(option.value) === String(form[fieldKey])
          ) || null
        }
        onChange={(option) => update(fieldKey, option?.value ?? "")}
        isSearchable
        isDisabled={saving}
      />
    );
  } else if (fieldKey === "note") {
    fieldControl = (
      <textarea
        placeholder={getInputPlaceholder({
          label: [label, fieldKey === "note" ? "" : " *"],
          id: `loan-${fieldKey}`,
          type: "textarea",
        })}
        id={`loan-${fieldKey}`}
        rows={3}
        value={form[fieldKey]}
        onChange={(event) => update(fieldKey, event.target.value)}
      />
    );
  } else {
    const inputType = fieldKey.endsWith("Date") ? "date" : "number";
    fieldControl = (
      <input
        placeholder={getInputPlaceholder({
          label: [label, fieldKey === "note" ? "" : " *"],
          id: `loan-${fieldKey}`,
          type: inputType,
        })}
        id={`loan-${fieldKey}`}
        type={inputType}
        min="0"
        step="any"
        value={form[fieldKey]}
        onChange={(event) => update(fieldKey, event.target.value)}
      />
    );
  }

  return (
    <div
      className={`employee-form-field ${fieldKey === "note" ? "wide" : ""}`}
      key={fieldKey}
    >
      <label htmlFor={`loan-${fieldKey}`}>
        {label}
        {fieldKey === "note" ? "" : " *"}
      </label>
      {fieldControl}
    </div>
  );
}

/** Shows all loan fields together and sends changes to the shared updater. */
function LoanFormFields({ form, update, choices, saving }) {
  return (
    <>
      {fieldGroups.map((fields, index) => (
        <section className="loan-field-group" key={index}>
          <h2>{index === 0 ? "Employee & loan" : "Amount & installments"}</h2>
          <div className="employee-form-fields">
            {fields.map(([fieldKey, label]) => (
              <LoanFormField
                key={fieldKey}
                fieldKey={fieldKey}
                label={label}
                form={form}
                update={update}
                choices={choices}
                saving={saving}
              />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

/** Resolves the route id and starts a clean form when the route changes. */
export default function LoanFormPage() {
  const { id } = useParams();
  return <LoanForm key={id || "new"} id={id} />;
}

/** Owns loan data loading, installment calculation, validation, and persistence. */
function LoanForm({ id }) {
  const edit = Boolean(id);
  const navigate = useNavigate();
  const savingLock = useRef(false);
  const [form, setForm] = useState(empty);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  // Load employee options and (for edits) the current loan in parallel.
  useEffect(() => {
    let active = true;
    Promise.all([
      new EmployeeService().getEmpList(),
      edit ? new LoanService().getOne(id) : Promise.resolve(null),
    ])
      .then(([employeeRows, loan]) => {
        if (!active) return;
        if (edit && !loan?.id) throw Error();

        setEmployees(
          (employeeRows || []).map((employee) => ({
            label: `${employeeName({ employee })} (${employee.emp_id})`,
            value: employee.id,
          }))
        );
        if (loan) {
          setForm({
            ...empty(),
            ...Object.fromEntries(
              Object.keys(empty()).map((key) => [
                key,
                loan[key] ?? empty()[key],
              ])
            ),
            employeeId: loan.employee?.id ?? loan.employeeId ?? "",
          });
        }
        setLoaded(true);
      })
      .catch(() => {
        if (active) setError("Unable to load loan form. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, edit, retry]);

  // Recalculate the suggested installment only when a calculation input changes.
  function update(fieldKey, nextValue) {
    setForm((current) => {
      const nextForm = { ...current, [fieldKey]: nextValue };
      if (
        ["amount", "interestPercentage", "installmentCount"].includes(fieldKey)
      ) {
        nextForm.installmentAmount = installment(nextForm);
      }
      return nextForm;
    });
  }

  const choices = {
    employeeId: employees,
    loanType: types,
    installmentType: installments,
  };

  // Validate the complete form before saving the loan.
  async function submit(event) {
    event.preventDefault();
    const message = validate(form);
    if (message) {
      setError(message);
      return;
    }
    setError("");
    if (savingLock.current || !loaded) return;

    savingLock.current = true;
    setSaving(true);
    try {
      const service = new LoanService();
      if (edit) await service.update(id, payload(form, true));
      else await service.create(payload(form));
      toast.success(edit ? "Loan updated" : "Loan created");
      navigate("/loan");
    } catch (cause) {
      const validationErrors = Object.values(
        cause?.response?.data?.errors || {}
      )
        .flat()
        .join(" ");
      setError(
        validationErrors ||
          cause?.response?.data?.message ||
          "Unable to save loan."
      );
    } finally {
      savingLock.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="employee-form-page loan-form loan-flat-form">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "Edit loan" : "Add loan"}</h1>
          <p>Enter the employee loan details and installment schedule.</p>
        </div>
        <Link className="employee-button back-arrow-button" to="/loan">
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>
      <section className="employee-form-content bonus-flat-content loan-flat-content">
        <header>
          <h2>Loan details</h2>
          <p>Set the employee, loan amount and installment schedule.</p>
        </header>
        {error && (
          <div role="alert" className="employee-error">
            {error}
            {!loaded && (
              <button onClick={() => setRetry((count) => count + 1)}>
                Retry
              </button>
            )}
          </div>
        )}
        {loading ? (
          <p role="status">Loading loan form…</p>
        ) : (
          <Renderer
            permissions={[
              edit ? permissions.loan.update : permissions.loan.create,
            ]}
          >
            <form onSubmit={submit}>
              <fieldset disabled={saving || !loaded}>
                <LoanFormFields
                  form={form}
                  update={update}
                  choices={choices}
                  saving={saving}
                />
                <p className="loan-installment-hint">
                  Installment suggestions use whole-number rounding. You can
                  edit the installment amount.
                </p>
                <footer className="employee-form-footer">
                  <span />
                  <button
                    type="submit"
                    className="employee-button primary"
                    disabled={saving || !loaded}
                  >
                    {saving
                      ? "Saving…"
                      : edit
                        ? "Update loan"
                        : "Create loan"}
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
