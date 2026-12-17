import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ReactSelect from "react-select";
import { toast } from "react-toastify";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import LoanPaymentService from "@/services/LoanPaymentService";
import EmployeeService from "@/services/EmployeeService";

import { Wizard, Footer } from "../bazar/BazarCommon";
import { money } from "../bazar/bazarFields";
import { empty, types, validate, payload, employeeName } from "./paymentFields";
import "./Payment.css";
import LoanService from "@/services/LoanService";
export default function PaymentFormPage() {
  const { id } = useParams();
  return <Form key={id || "new"} id={id} />;
}
function Form({ id }) {
  const edit = !!id,
    navigate = useNavigate(),
    running = useRef(false),
    [form, setForm] = useState(empty),
    [loans, setLoans] = useState([]),
    [departments, setDepartments] = useState([]),
    [employees, setEmployees] = useState([]),
    [loading, setLoading] = useState(true),
    [loaded, setLoaded] = useState(false),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0),
    [paymentInfo, setPaymentInfo] = useState(null),
    [balanceError, setBalanceError] = useState(""),
    [balanceRetry, setBalanceRetry] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.all([
      new EmployeeService().getEmpList(),
      edit ? new LoanPaymentService().getOne(id) : Promise.resolve(null),
    ])
      .then(([emp, row]) => {
        if (!active) return;
        if (edit && !row?.id) throw Error();
        setEmployees(
          (emp || []).map((r) => ({
            label: employeeName({ employee: r }) + " (" + r.emp_id + ")",
            value: r.id,
          }))
        );
        if (row)
          setForm({
            ...empty(),
            ...Object.fromEntries(
              Object.keys(empty()).map((k) => [k, row[k] ?? empty()[k]])
            ),
            employeeId: row.employee?.id ?? row.employeeId ?? "",
            loanId: row.loan?.id ?? row.loanId ?? "",
          });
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
  useEffect(() => {
    let active = true;
    setLoans([]);
    if (form.employeeId)
      new LoanService()
        .getLoansWithEmployeeId(form.employeeId)
        .then((list) => {
          if (active)
            setLoans(
              (list || []).map((r) => ({
                ...r,
                value: r.id,
                label: `${r.loanId} · ${r.loanType} · ${money(r.amount)}`,
              }))
            );
        })
        .catch(() => {
          if (active) setError("Unable to load employee loans. Please retry.");
        });
    return () => {
      active = false;
    };
  }, [form.employeeId, retry]);
  useEffect(() => {
    let active = true;
    setPaymentInfo(null);
    setBalanceError("");
    if (form.loanId)
      new LoanPaymentService()
        .getPaymentWithLoanId(form.loanId)
        .then((info) => {
          if (active) setPaymentInfo(info);
        })
        .catch(() => {
          if (active) setBalanceError("Unable to load payment history.");
        });
    return () => {
      active = false;
    };
  }, [form.loanId]);
  const update = (key, v) =>
    setForm((old) => ({
      ...old,
      [key]: v,
      ...(key === "employeeId" ? { loanId: "" } : {}),
    }));
  const choices = {
    employeeId: employees,
    loanId: loans,
    paymentMethod: types,
  };
  const groups = [
    [
      ["employeeId", "Employee"],
      ["loanId", "Loan"],
      ["date", "Payment date"],
    ],
    [
      ["amount", "Amount"],
      ["paymentMethod", "Payment method"],
    ],
  ];
  async function next() {
    const message = validate(form);
    if (message) {
      setError(message);
      return;
    }
    setError("");
    if (running.current || !loaded) return;
    running.current = true;
    setSaving(true);
    try {
      const svc = new LoanPaymentService();
      if (edit) await svc.update(id, payload(form, true));
      else await svc.create(payload(form));
      toast.success(edit ? "Payment updated" : "Payment created");
      navigate("/payloan");
    } catch (cause) {
      setError(
        Object.values(cause?.response?.data?.errors || {})
          .flat()
          .join(" ") ||
          cause?.response?.data?.message ||
          "Unable to save loan."
      );
    } finally {
      running.current = false;
      setSaving(false);
    }
  }
  return (
    <div className="bazar-form payment-form">
      <Wizard
        title={edit ? "EDIT LOAN PAYMENT" : "ADD LOAN PAYMENT"}
        back="/payloan"
        steps={["Employee & loan", "Payment details", "Review & save"]}
      >
        {error && (
          <div role="alert" className="employee-error">
            {error}
            {!loaded && (
              <button onClick={() => setRetry((n) => n + 1)}>Retry</button>
            )}
          </div>
        )}
        {loading ? (
          <p role="status">Loading loan form…</p>
        ) : (
          <Renderer
            permissions={[
              edit
                ? permissions.loanPayment.update
                : permissions.loanPayment.create,
            ]}
          >
            <fieldset disabled={saving || !loaded}>
              <div className="employee-form-fields">
                {groups.flat().map(([key, label]) => {
                  let options = choices[key] || [];
                  if (
                    form[key] &&
                    choices[key] &&
                    !options.some((o) => String(o.value) === String(form[key]))
                  )
                    options = [
                      ...options,
                      { value: form[key], label: String(form[key]) },
                    ];
                  return (
                    <div className="employee-form-field" key={key}>
                      <label htmlFor={"loan-" + key}>
                        {label}
                        {key === "note" ? "" : " *"}
                      </label>
                      {choices[key] ? (
                        <ReactSelect
                          inputId={"loan-" + key}
                          className="react-select"
                          classNamePrefix="select"
                          options={options}
                          value={
                            options.find(
                              (o) => String(o.value) === String(form[key])
                            ) || null
                          }
                          onChange={(o) => update(key, o?.value ?? "")}
                          isSearchable
                          isDisabled={saving}
                        />
                      ) : key === "note" ? (
                        <textarea
                          placeholder={getInputPlaceholder({
                            label: [label, key === "note" ? "" : " *"],
                            id: "loan-" + key,
                            type: "textarea",
                          })}
                          id={"loan-" + key}
                          rows={3}
                          value={form[key]}
                          onChange={(e) => update(key, e.target.value)}
                        />
                      ) : (
                        <input
                          placeholder={getInputPlaceholder({
                            label: [label, key === "note" ? "" : " *"],
                            id: "loan-" + key,
                            type: key === "date" ? "date" : "number",
                          })}
                          id={"loan-" + key}
                          type={key === "date" ? "date" : "number"}
                          min="0"
                          step="any"
                          value={form[key]}
                          onChange={(e) => update(key, e.target.value)}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
              <p>
                Payment amounts are saved against the selected employee and
                loan.
              </p>
              {form.loanId && (
                <p>
                  Paid so far:{" "}
                  <strong>
                    {paymentInfo ? money(paymentInfo.amountPaidSoFar) : "—"}
                  </strong>{" "}
                  · Loan amount:{" "}
                  <strong>
                    {money(
                      loans.find((r) => String(r.id) === String(form.loanId))
                        ?.amount
                    )}
                  </strong>{" "}
                  · Due payment:{" "}
                  <strong>
                    {paymentInfo &&
                    loans.some((r) => String(r.id) === String(form.loanId))
                      ? money(
                          Number(
                            loans.find(
                              (r) => String(r.id) === String(form.loanId)
                            ).amount
                          ) - Number(paymentInfo.amountPaidSoFar || 0)
                        )
                      : "—"}
                  </strong>
                </p>
              )}
              {balanceError && <p role="alert">{balanceError}</p>}
              <Footer
                busy={saving || !loaded}
                lastLabel={edit ? "Update loan" : "Create loan"}
                onNext={next}
              />
            </fieldset>
          </Renderer>
        )}
      </Wizard>
    </div>
  );
}
