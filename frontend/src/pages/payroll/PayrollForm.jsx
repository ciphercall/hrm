import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import PayrollService from "@/services/PayrollService";
import EmployeeService from "@/services/EmployeeService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import Icon from "@/components/ui/Icon";
import {
  empty,
  fromPayroll,
  payrollPayload,
  employeeName,
  money,
  value,
  earningFields,
  deductionFields,
  settlementFields,
} from "./payrollFields";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./Payroll.css";
const paymentOptions = [
  "Credit Card",
  "Debit Card",
  "PayPal",
  "Bank Transfer",
  "Cash",
].map((value) => ({ value, label: value }));
const numeric = (key, label) => [key, label, "number"];
const editGroups = [
  {
    title: "Employee & earnings",
    description: "Review the payroll employee, month and salary components.",
    fields: [
      ["employeeId", "Employee", "select", true],
      ["sectorId", "Sector", "select", true],
      ["month", "Payroll month", "month", true],
      ...earningFields.map(([key, label]) => numeric(key, label)),
    ],
  },
  {
    title: "Deductions & payment",
    description: "Review deductions, payable amounts and settlement totals.",
    fields: [
      ...deductionFields.map(([key, label]) => numeric(key, label)),
      ...settlementFields.map(([key, label]) => numeric(key, label)),
    ],
  },
  {
    title: "Review & save",
    description: "Check the payroll information before saving.",
    fields: [],
  },
];
const createGroups = [
  {
    title: "Employee & earnings",
    description:
      "Select the employee and payroll date, then enter salary components.",
    fields: [
      ["employeeId", "Employee", "select", true],
      ["sectorId", "Sector", "select", true],
      ["date", "Payroll date", "date", true],
      ["paymentMethod", "Payment method", "select"],
      ...["basic", "house", "medical", "food", "transportAllowance"].map(
        (key) =>
          numeric(
            key,
            {
              basic: "Basic",
              house: "House allowance",
              medical: "Medical allowance",
              food: "Food allowance",
              transportAllowance: "Transport allowance",
            }[key]
          )
      ),
    ],
  },
  {
    title: "Deductions & notes",
    description: "Enter deductions, other payments and any payroll notes.",
    fields: [
      ...[
        "mess",
        "quarter",
        "absDays",
        "absTk",
        "providentFund",
        "advSalary",
        "punish",
        "serviceBill",
        "tax",
        "loanAdjPf",
        "loanAdjPer",
      ].map((key) =>
        numeric(
          key,
          {
            mess: "Meal cost",
            quarter: "Quarter",
            absDays: "Absent days",
            absTk: "Absence deduction",
            providentFund: "Provident fund",
            advSalary: "Advance salary",
            punish: "Punishment",
            serviceBill: "Service bill",
            tax: "Tax",
            loanAdjPf: "PF loan adjustment",
            loanAdjPer: "Personal loan adjustment",
          }[key]
        )
      ),
      ["othersPaymentPay", "Other payments payable", "text"],
      ["othersPaymentRec", "Other payments receivable", "text"],
      ["note", "Note", "textarea"],
    ],
  },
  {
    title: "Review & save",
    description: "Check the payroll information before saving.",
    fields: [],
  },
];
export function PayrollFormContent({ id }) {
  const edit = !!id,
    navigate = useNavigate(),
    running = useRef(false),
    groups = edit ? editGroups : createGroups;
  const [form, setForm] = useState(() => empty(edit)),
    [original, setOriginal] = useState(null),
    [reading, setReading] = useState(edit),
    [loaded, setLoaded] = useState(!edit),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [errors, setErrors] = useState({}),
    [retry, setRetry] = useState(0);
  const [choices, setChoices] = useState({
      employeeId: [],
      sectorId: [],
      paymentMethod: paymentOptions,
    }),
    [choiceError, setChoiceError] = useState(""),
    [choiceRetry, setChoiceRetry] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.all([
      new EmployeeService().getEmpList(),
      new SectorService().getSecList(),
    ])
      .then(([employees, sectors]) => {
        if (active) {
          setChoices({
            employeeId: (employees || []).map((row) => ({
              value: String(row.id),
              label: `${employeeName({ employee: row })} (${row.emp_id})`,
            })),
            sectorId: (sectors || []).map((row) => ({
              value: String(row.id),
              label: sectorLabel(row),
              code: row.sectorCode,
            })),
            paymentMethod: paymentOptions,
          });
          setChoiceError("");
        }
      })
      .catch(() => {
        if (active)
          setChoiceError("Unable to load employee and sector choices.");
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
    new PayrollService()
      .getOne(id)
      .then((row) => {
        if (!row?.id) throw Error();
        if (active) {
          setOriginal(row);
          setForm(fromPayroll(row));
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) setError("Unable to load this payroll. Please retry.");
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
    if (
      !form.employeeId ||
      !form.sectorId ||
      !(edit ? form.month : form.date)
    ) {
      setError("Select an employee, sector and payroll period.");
      return false;
    }
    for (let i = 0; i < 2; i++) {
      if (
        groups[i].fields.some(
          ([key, , type]) =>
            type === "number" &&
            form[key] !== "" &&
            !Number.isFinite(Number(form[key]))
        )
      ) {
        setError("Enter valid numeric payroll amounts.");
        return false;
      }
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
      const service = new PayrollService(),
        payload = payrollPayload(form, edit);
      if (edit) await service.update(id, payload);
      else await service.create(payload);
      toast.success(
        edit ? "Payroll updated successfully" : "Payroll created successfully"
      );
      navigate("/payroll");
    } catch (err) {
      const validation = err?.response?.data?.errors || {};
      setErrors(validation);
      setError(
        err?.response?.data?.message ||
          "Unable to save the payroll. Please retry."
      );
    } finally {
      running.current = false;
      setSaving(false);
    }
  }
  const options = (key) => {
    const list = [...(choices[key] || [])];
    if (form[key] && !list.some((row) => row.value === String(form[key]))) {
      const labels = {
        employeeId: original ? employeeName(original) : null,
        sectorId: original?.sector ? sectorLabel(original.sector) : null,
      };
      list.push({
        value: String(form[key]),
        label: labels[key] || String(form[key]),
      });
    }
    return list;
  };
  const review = groups
    .slice(0, 2)
    .flatMap((group) =>
      group.fields.map(([key, label, type]) => [
        label,
        type === "select"
          ? options(key).find((row) => row.value === String(form[key]))?.label
          : type === "number"
            ? money(form[key])
            : form[key],
      ])
    );
  return (
    <div className="employee-form-page">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "Edit payroll" : "Add payroll"}</h1>
          <p>Set the payroll scope and schedule, then review before saving.</p>
        </div>
        <Link className="employee-button back-arrow-button" to="/payroll">
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>
      <div className="employee-form-layout employee-form-flat">
        <section className="employee-form-content">
          <header>
            <h2>Payroll details</h2>
            <p>
              Set the employee, payroll period, earnings, deductions and payment
              information.
            </p>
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
                Retry choices
              </button>
            </div>
          )}
          {reading ? (
            <div role="status" className="employee-form-skeleton">
              Loading payroll…
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} />
              ))}
            </div>
          ) : (
            <form onSubmit={submit}>
              <fieldset disabled={saving || !loaded}>
                <div className="employee-form-fields">
                  {groups
                    .flatMap((group) => group.fields)
                    .map(([key, label, type, required]) => {
                      const props = {
                        id: `payroll-${key}`,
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
                              <option value="">
                                Select {label.toLowerCase()}
                              </option>
                              {options(key).map((option) => (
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
                <footer className="employee-form-footer">
                  <button type="submit" className="employee-button primary">
                    {saving
                      ? "Saving…"
                      : edit
                        ? "Update payroll"
                        : "Create payroll"}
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
export default function PayrollForm() {
  const { id } = useParams();
  return <PayrollFormContent key={id || "create"} id={id} />;
}
