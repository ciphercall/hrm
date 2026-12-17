import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ReactSelect from "react-select";
import { toast } from "react-toastify";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import MessDepositService from "@/services/MessDepositService";
import EmployeeService from "@/services/EmployeeService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import DepartmentService from "@/services/DepartmentService";
import { Back } from "../bazar/BazarCommon";
import { money } from "../bazar/bazarFields";
import { empty, types, validate, payload, employeeName } from "./depositFields";
import "./MessDeposit.css";
import "../employees/css/Employees.css";
import "../bazar/Bazar.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
export default function MessDepositFormPage() {
  const { id } = useParams();
  return <Form key={id || "new"} id={id} />;
}
function Form({ id }) {
  const edit = !!id,
    navigate = useNavigate(),
    running = useRef(false),
    [form, setForm] = useState(empty),
    [sectors, setSectors] = useState([]),
    [departments, setDepartments] = useState([]),
    [employees, setEmployees] = useState([]),
    [loading, setLoading] = useState(true),
    [loaded, setLoaded] = useState(false),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0),
    [balance, setBalance] = useState(null),
    [balanceError, setBalanceError] = useState(""),
    [balanceRetry, setBalanceRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    Promise.all([
      new SectorService().getSecList(),
      new DepartmentService().getAll(),
      new EmployeeService().getEmpList(),
      edit ? new MessDepositService().getOne(id) : Promise.resolve(null),
    ])
      .then(([sec, dep, emp, row]) => {
        if (!active) return;
        if (edit && !row?.id) throw Error();
        setSectors(
          (sec || []).map((r) => ({
            label: sectorLabel(r),
            value: r.id,
            code: r.sectorCode,
          }))
        );
        setEmployees(
          (emp || []).map((r) => ({
            label: employeeName({ employee: r }) + " (" + r.emp_id + ")",
            value: r.id,
          }))
        );
        setDepartments(
          (dep || []).map((r) => ({ label: r.name, value: r.id }))
        );
        if (row)
          setForm({
            ...empty(),
            ...Object.fromEntries(
              Object.keys(empty()).map((k) => [k, row[k] ?? empty()[k]])
            ),
            employeeId: row.employee?.id ?? row.employeeId ?? "",
            sectorId: row.sector?.id ?? row.sectorId ?? "",
            departmentId: row.department?.id ?? row.departmentId ?? "",
            tDate: String(row.tDate || "").slice(0, 10),
            dAmount: Math.abs(Number(row.dAmount)),
          });
        setLoaded(true);
      })
      .catch(() => {
        if (active) setError("Unable to load deposit form. Please retry.");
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
    setBalance(null);
    setBalanceError("");
    if (form.employeeId)
      new MessDepositService()
        .getWithEmployeeId(form.employeeId)
        .then((v) => {
          if (
            v?.totalDepAmount == null ||
            !Number.isFinite(Number(v.totalDepAmount))
          )
            throw Error();
          if (active) setBalance(Number(v.totalDepAmount));
        })
        .catch(() => {
          if (active)
            setBalanceError("Unable to load the employee deposit balance.");
        });
    return () => {
      active = false;
    };
  }, [form.employeeId, balanceRetry]);
  const update = (key, v) => setForm((old) => ({ ...old, [key]: v }));
  const choices = {
    employeeId: employees,
    sectorId: sectors,
    departmentId: departments,
    tType: types,
  };
  async function submit(event) {
    event.preventDefault();
    const message = validate(form, balance);
    if (message) {
      setError(message);
      return;
    }
    setError("");
    if (running.current || !loaded) return;
    running.current = true;
    setSaving(true);
    try {
      const svc = new MessDepositService();
      if (edit) await svc.update(id, payload(form, true));
      else await svc.create(payload(form));
      toast.success(edit ? "Deposit updated" : "Deposit created");
      navigate("/messdeposit");
    } catch (cause) {
      setError(
        Object.values(cause?.response?.data?.errors || {})
          .flat()
          .join(" ") ||
          cause?.response?.data?.message ||
          "Unable to save deposit."
      );
    } finally {
      running.current = false;
      setSaving(false);
    }
  }
  return (
    <div className="employee-form-page bazar-form deposit-form">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "Edit Mess Deposit" : "Add Mess Deposit"}</h1>
          <p>Record an employee deposit or withdrawal.</p>
        </div>
        <Back to="/messdeposit" />
      </header>
      <div className="employee-form-layout">
        <section className="employee-form-content">
          {error && (
            <div role="alert" className="employee-error">
              {error}
              {!loaded && (
                <button onClick={() => setRetry((n) => n + 1)}>Retry</button>
              )}
            </div>
          )}
          {loading ? (
            <p role="status">Loading deposit form…</p>
          ) : (
            <Renderer
              permissions={[
                edit
                  ? permissions.messDeposit.update
                  : permissions.messDeposit.create,
              ]}
            >
              <form onSubmit={submit}>
                <fieldset disabled={saving || !loaded}>
                  <div className="employee-form-fields">
                    {[
                      ["employeeId", "Employee"],
                      ["sectorId", "Sector"],
                      ["departmentId", "Department"],
                      ["tType", "Transaction type"],
                      ["tDate", "Transaction date"],
                      ["dAmount", "Amount"],
                      ["note", "Note"],
                    ].map(([key, label]) => {
                      let options = choices[key] || [];
                      if (
                        form[key] &&
                        choices[key] &&
                        !options.some(
                          (o) => String(o.value) === String(form[key])
                        )
                      )
                        options = [
                          ...options,
                          { value: form[key], label: String(form[key]) },
                        ];
                      return (
                        <div
                          className={`employee-form-field ${key === "note" ? "deposit-field-note" : ""}`}
                          key={key}
                        >
                          <label htmlFor={"deposit-" + key}>
                            {label}
                            {key === "note" ? "" : " *"}
                          </label>
                          {choices[key] ? (
                            <ReactSelect
                              inputId={"deposit-" + key}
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
                                id: "deposit-" + key,
                                type: "textarea",
                              })}
                              id={"deposit-" + key}
                              rows={3}
                              value={form[key]}
                              onChange={(e) => update(key, e.target.value)}
                            />
                          ) : (
                            <input
                              placeholder={getInputPlaceholder({
                                label: [label, key === "note" ? "" : " *"],
                                id: "deposit-" + key,
                                type: key === "tDate" ? "date" : "number",
                              })}
                              id={"deposit-" + key}
                              type={key === "tDate" ? "date" : "number"}
                              min={key === "dAmount" ? 0 : undefined}
                              step="any"
                              value={form[key]}
                              onChange={(e) => update(key, e.target.value)}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {form.employeeId && (
                    <p>
                      Employee deposit balance:{" "}
                      <strong>
                        {balanceError
                          ? "Unavailable"
                          : balance === null
                            ? "Loading…"
                            : money(balance)}
                      </strong>
                    </p>
                  )}
                  {balanceError && (
                    <div role="alert" className="employee-error">
                      {balanceError}
                      <button
                        type="button"
                        onClick={() => setBalanceRetry((n) => n + 1)}
                      >
                        Retry balance
                      </button>
                    </div>
                  )}
                  <footer className="employee-form-footer">
                    <button
                      type="submit"
                      className="employee-button primary"
                      disabled={saving || !loaded}
                    >
                      {saving
                        ? "Saving…"
                        : edit
                          ? "Update deposit"
                          : "Create deposit"}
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
