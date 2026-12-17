import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import dayjs from "dayjs";
import ReactSelect from "react-select";
import { toast } from "react-toastify";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import ContractualWorkerService from "@/services/ContractualWorkerService";
import { Back } from "./ContractCommon";
import { workerTypes } from "./contractFields";
const empty = () => ({
  name: "",
  mobile: "",
  address: "",
  workerType: "",
  paymentCycle: "",
  paymentAmount: "",
  joinDate: dayjs().format("YYYY-MM-DD"),
  referBy: "",
  note: "",
});
const groups = [
  [
    ["name", "Worker name", "text"],
    ["mobile", "Mobile", "tel"],
    ["workerType", "Worker type", "types"],
    ["joinDate", "Joining date", "date"],
  ],
  [
    ["paymentCycle", "Payment cycle", "cycles"],
    ["paymentAmount", "Payment amount", "number"],
    ["referBy", "Referred by", "text"],
    ["address", "Address", "textarea"],
    ["note", "Note", "textarea"],
  ],
];
const options = {
  types: workerTypes,
  cycles: ["Monthly", "Bi-Weekly", "Weekly", "Other"].map((label) => ({
    label,
    value: label.toLowerCase(),
  })),
};
export default function ContractWorkerForm() {
  const { id } = useParams();
  return <Form key={id || "new"} id={id} />;
}
function Form({ id }) {
  const edit = !!id,
    navigate = useNavigate(),
    running = useRef(false),
    [form, setForm] = useState(empty),
    [loading, setLoading] = useState(edit),
    [loaded, setLoaded] = useState(!edit),
    [error, setError] = useState(""),
    [saving, setSaving] = useState(false),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!edit) return;
    let active = true;
    setLoading(true);
    new ContractualWorkerService()
      .getOne(id)
      .then((row) => {
        if (!row?.id) throw Error();
        if (active) {
          setForm(
            Object.fromEntries(
              Object.keys(empty()).map((key) => [
                key,
                key === "joinDate"
                  ? String(row[key] || "").slice(0, 10)
                  : (row[key] ?? ""),
              ])
            )
          );
          setLoaded(true);
          setError("");
        }
      })
      .catch(() => {
        if (active) setError("Unable to load worker. Retry to continue.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, edit, retry]);
  function validate() {
    if (
      !form.name.trim() ||
      !form.mobile.trim() ||
      !form.workerType ||
      !form.joinDate
    )
      return "Name, mobile, worker type and joining date are required.";
    if (
      !form.paymentCycle ||
      form.paymentAmount === "" ||
      !Number.isFinite(Number(form.paymentAmount)) ||
      Number(form.paymentAmount) < 0
    )
      return "Choose a payment cycle and enter a valid non-negative amount.";
    return "";
  }
  async function submit() {
    const message = validate();
    if (message) {
      setError(message);
      return;
    }
    setError("");
    if (running.current || !loaded) return;
    running.current = true;
    setSaving(true);
    try {
      const payload = new FormData();
      Object.entries(form).forEach(([key, value]) =>
        payload.append(key, value)
      );
      payload.append("status", "pending");
      if (edit) payload.append("_method", "PATCH");
      const svc = new ContractualWorkerService();
      if (edit) await svc.update(id, payload);
      else await svc.create(payload);
      toast.success(edit ? "Worker updated" : "Worker created");
      navigate("/contractual-workers");
    } catch (cause) {
      setError(
        Object.values(cause?.response?.data?.errors || {})
          .flat()
          .join(" ") ||
          cause?.response?.data?.message ||
          "Unable to save worker."
      );
    } finally {
      running.current = false;
      setSaving(false);
    }
  }
  const all = groups.flat();
  return (
    <div className="employee-form-page contractual-page contract-worker-form">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "EDIT CONTRACTUAL WORKER" : "ADD CONTRACTUAL WORKER"}</h1>
          <p>Enter worker information, payment details, and notes.</p>
        </div>
        <Back to="/contractual-workers" />
      </header>
      <section className="employee-form-content">
        <header>
          <span className="employee-eyebrow">WORKER DETAILS</span>
          <h2>{edit ? "Update worker details" : "Worker details"}</h2>
        </header>
        {error && (
          <div className="employee-error" role="alert">
            {error}
            {!loaded && (
              <button onClick={() => setRetry((n) => n + 1)}>Retry</button>
            )}
          </div>
        )}
        {loading ? (
          <p role="status">Loading worker…</p>
        ) : (
          <Renderer
            permissions={[
              edit
                ? permissions.contractualWorker.update
                : permissions.contractualWorker.create,
            ]}
          >
            <fieldset disabled={saving || !loaded}>
              <div className="employee-form-fields">
                {all.map(([key, label, type]) => {
                  const list = [...(options[type] || [])];
                  if (
                    options[type] &&
                    form[key] &&
                    !list.some((option) => option.value === form[key])
                  )
                    list.push({ value: form[key], label: form[key] });
                  return (
                    <div
                      className={`employee-form-field contract-worker-field-${key}`}
                      key={key}
                    >
                      <label htmlFor={`worker-${key}`}>{label}</label>
                      {options[type] ? (
                        <ReactSelect
                          className="react-select"
                          classNamePrefix="select"
                          inputId={`worker-${key}`}
                          options={list}
                          value={
                            list.find((option) => option.value === form[key]) ||
                            null
                          }
                          onChange={(option) =>
                            setForm((value) => ({
                              ...value,
                              [key]: option?.value ?? "",
                            }))
                          }
                          isSearchable
                          isDisabled={saving}
                        />
                      ) : type === "textarea" ? (
                        <textarea
                          placeholder={getInputPlaceholder({
                            label: label,
                            id: `worker-${key}`,
                            type: "textarea",
                          })}
                          id={`worker-${key}`}
                          rows={3}
                          value={form[key]}
                          onChange={(event) =>
                            setForm((value) => ({
                              ...value,
                              [key]: event.target.value,
                            }))
                          }
                        />
                      ) : (
                        <input
                          placeholder={getInputPlaceholder({
                            label: label,
                            id: `worker-${key}`,
                            type: type,
                          })}
                          id={`worker-${key}`}
                          type={type}
                          min={type === "number" ? 0 : undefined}
                          step="any"
                          value={form[key]}
                          onChange={(event) =>
                            setForm((value) => ({
                              ...value,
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
                <button
                  type="button"
                  disabled={saving || !loaded}
                  className="employee-button primary"
                  onClick={submit}
                >
                  {saving
                    ? "Please wait…"
                    : edit
                      ? "Update worker"
                      : "Create worker"}
                </button>
              </footer>
            </fieldset>
          </Renderer>
        )}
      </section>
    </div>
  );
}
