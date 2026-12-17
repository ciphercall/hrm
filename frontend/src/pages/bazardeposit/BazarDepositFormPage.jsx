import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ReactSelect from "react-select";
import { toast } from "react-toastify";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import BazarDepositService from "@/services/BazarDepositService";
import BazarService from "@/services/BazarService";
import SectorService from "@/services/SectorService";
import DepartmentService from "@/services/DepartmentService";
import { Back } from "../bazar/BazarCommon";
import { money } from "../bazar/bazarFields";
import { empty, types, validate, payload } from "./depositFields";
import "../employees/css/Employees.css";
import "../bazar/Bazar.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./BazarDeposit.css";

export default function BazarDepositFormPage({
  modal = false,
  recordId,
  onSuccess,
}) {
  const { id: routeId } = useParams();
  const id = modal ? recordId : routeId;
  return <Form key={id || "new"} id={id} modal={modal} onSuccess={onSuccess} />;
}

function Form({ id, modal, onSuccess }) {
  const edit = !!id;
  const navigate = useNavigate();
  const running = useRef(false);
  const [form, setForm] = useState(empty);
  const [sectors, setSectors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [balance, setBalance] = useState(null);
  const [balanceError, setBalanceError] = useState("");
  const [balanceRetry, setBalanceRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoaded(false);
    setError("");
    Promise.all([
      new SectorService().getMealProviders(),
      new DepartmentService().getAll(),
      edit ? new BazarDepositService().getOne(id) : Promise.resolve(null),
    ])
      .then(([sectorRows, departmentRows, row]) => {
        if (!active) return;
        if (edit && !row?.id) throw Error("Deposit not found");
        setSectors(sectorRows || []);
        setDepartments(
          (departmentRows || []).map((item) => ({
            label: item.name,
            value: item.id,
          }))
        );
        if (row) {
          setForm({
            ...empty(),
            ...Object.fromEntries(
              Object.keys(empty()).map((key) => [key, row[key] ?? empty()[key]])
            ),
            sectorId: row.sector?.id ?? row.sectorId ?? "",
            departmentId: row.department?.id ?? row.departmentId ?? "",
            depDate: String(row.depDate || "").slice(0, 10),
            dAmount: Math.abs(Number(row.dAmount)),
          });
        }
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
    if (form.sectorId) {
      new BazarService()
        .getBazarBalanceBySector(form.sectorId)
        .then((amount) => {
          if (amount == null || !Number.isFinite(Number(amount))) throw Error();
          if (active) setBalance(Number(amount));
        })
        .catch(() => {
          if (active)
            setBalanceError(
              "Unable to load the sector balance. Retry before withdrawing."
            );
        });
    }
    return () => {
      active = false;
    };
  }, [form.sectorId, balanceRetry]);

  const update = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));
  const selectors = {
    sectorId: sectors,
    departmentId: departments,
    depType: types,
  };

  async function submit(event) {
    event.preventDefault();
    const message = validate(form, balance);
    if (message) {
      setError(message);
      return;
    }
    if (running.current || !loaded) return;
    running.current = true;
    setSaving(true);
    setError("");
    try {
      const service = new BazarDepositService();
      if (edit) await service.update(id, payload(form, true));
      else await service.create(payload(form));
      toast.success(edit ? "Deposit updated" : "Deposit created");
      if (onSuccess) onSuccess();
      else navigate("/bazardeposit");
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

  const content = loading ? (
    <p role="status">Loading deposit form…</p>
  ) : (
    <Renderer
      permissions={[
        edit
          ? permissions.bazarDeposit.update
          : permissions.bazarDeposit.create,
      ]}
    >
      <form onSubmit={submit}>
        <fieldset disabled={saving || !loaded}>
          <div className="employee-form-fields">
            {[
              ["sectorId", "Sector"],
              ["departmentId", "Department"],
              ["depType", "Transaction type"],
              ["depDate", "Transaction date"],
              ["dAmount", "Amount"],
              ["note", "Note"],
            ].map(([key, label]) => {
              let options = selectors[key] || [];
              if (
                form[key] &&
                selectors[key] &&
                !options.some(
                  (option) => String(option.value) === String(form[key])
                )
              ) {
                options = [
                  ...options,
                  { value: form[key], label: String(form[key]) },
                ];
              }
              return (
                <div
                  className={`employee-form-field deposit-field-${key}`}
                  key={key}
                >
                  <label htmlFor={`deposit-${key}`}>
                    {label}
                    {key === "note" ? "" : " *"}
                  </label>
                  {selectors[key] ? (
                    <ReactSelect
                      inputId={`deposit-${key}`}
                      className="react-select"
                      classNamePrefix="select"
                      options={options}
                      value={
                        options.find(
                          (option) => String(option.value) === String(form[key])
                        ) || null
                      }
                      onChange={(option) => update(key, option?.value ?? "")}
                      isSearchable
                      isDisabled={saving}
                    />
                  ) : key === "note" ? (
                    <textarea
                      id={`deposit-${key}`}
                      placeholder={getInputPlaceholder({
                        label: "Note",
                        id: `deposit-${key}`,
                        type: "textarea",
                      })}
                      rows={3}
                      value={form[key]}
                      onChange={(event) => update(key, event.target.value)}
                    />
                  ) : (
                    <input
                      id={`deposit-${key}`}
                      placeholder={getInputPlaceholder({
                        label,
                        id: `deposit-${key}`,
                        type: key === "depDate" ? "date" : "number",
                      })}
                      type={key === "depDate" ? "date" : "number"}
                      min={key === "dAmount" ? 0 : undefined}
                      step="any"
                      value={form[key]}
                      onChange={(event) => update(key, event.target.value)}
                    />
                  )}
                </div>
              );
            })}
          </div>
          {form.sectorId && (
            <p className="deposit-balance">
              Available sector balance:{" "}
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
                onClick={() => setBalanceRetry((current) => current + 1)}
              >
                Retry balance
              </button>
            </div>
          )}
          {error && (
            <div role="alert" className="employee-error">
              {error}
              {!loaded && (
                <button
                  type="button"
                  onClick={() => setRetry((current) => current + 1)}
                >
                  Retry
                </button>
              )}
            </div>
          )}
          <footer className="employee-form-footer">
            {!modal && <Back to="/bazardeposit" />}
            <button
              type="submit"
              className="employee-button primary"
              disabled={saving || !loaded}
            >
              {saving ? "Saving…" : edit ? "Update deposit" : "Create deposit"}
            </button>
          </footer>
        </fieldset>
      </form>
    </Renderer>
  );

  return (
    <div
      className={`employee-form-page deposit-form${modal ? " deposit-modal-form" : ""}`}
    >
      {!modal && (
        <header className="employee-page-heading">
          <div>
            <h1>{edit ? "Edit bazar deposit" : "Add bazar deposit"}</h1>
            <p>Record a deposit or withdrawal for a sector.</p>
          </div>
        </header>
      )}
      <div className="employee-form-layout">
        <section className="employee-form-content">
          {error && loading && (
            <div role="alert" className="employee-error">
              {error}
              <button
                type="button"
                onClick={() => setRetry((current) => current + 1)}
              >
                Retry
              </button>
            </div>
          )}
          {content}
        </section>
      </div>
    </div>
  );
}
