import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import HrSettingService from "@/services/HrSettingService";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./HrSetting.css";

const numericFields = [
  ["loanInt", "Loan interest"],
  ["pfInterest", "PF interest"],
  ["totalHoliday", "Total holiday"],
  ["workerOverTimeRate", "Worker overtime rate"],
  ["officerOverTimeRate", "Officer overtime rate"],
  ["guestMealRate", "Guest meal rate"],
  ["workerMealRate", "Worker meal rate"],
  ["hOfficeEmpMealRate", "Head office meal rate"],
  ["pfProfit", "PF profit"],
  ["messDepositAmount", "Mess deposit amount"],
  ["probationPeriod", "Probation period"],
];

const steps = [
  {
    title: "Financial rates",
    description: "Set loan, provident fund and overtime rates.",
  },
  {
    title: "Benefits & policy",
    description: "Set meal, holiday, probation and effective date values.",
  },
  {
    title: "Review & save",
    description: "Review the HR setting before saving.",
  },
];

const blank = () =>
  Object.fromEntries([
    ...numericFields.map(([key]) => [key, ""]),
    ["goDate", ""],
    ["others", ""],
    ["note", ""],
    ["status", ""],
  ]);

/** Renders numeric policy values using the existing labels and native inputs. */
function HrNumericFields({ fields, form, onChange }) {
  return fields.map(([key, label]) => (
    <div className="employee-form-field" key={key}>
      <label htmlFor={`hr-${key}`}>{label} *</label>
      <input
        id={`hr-${key}`}
        type="number"
        step="any"
        placeholder={`Enter ${label.toLowerCase()}`}
        value={form[key]}
        onChange={(event) => onChange(key, event.target.value)}
        required
      />
    </div>
  ));
}

/** Renders meal/benefit inputs, freeform notes, and the status selector. */
function HrBenefitsFields({ form, onChange }) {
  return (
    <>
      <HrNumericFields
        fields={numericFields.slice(5)}
        form={form}
        onChange={onChange}
      />
      <div className="employee-form-field">
        <label htmlFor="hr-go-date">Effective date *</label>
        <input
          id="hr-go-date"
          type="date"
          value={form.goDate}
          onChange={(event) => onChange("goDate", event.target.value)}
          required
        />
      </div>
      <div className="employee-form-field">
        <label htmlFor="hr-others">Other settings</label>
        <textarea
          id="hr-others"
          rows={3}
          placeholder="Add other settings"
          value={form.others}
          onChange={(event) => onChange("others", event.target.value)}
        />
      </div>
      <div className="employee-form-field">
        <label htmlFor="hr-note">Note</label>
        <textarea
          id="hr-note"
          rows={3}
          placeholder="Add a note"
          value={form.note}
          onChange={(event) => onChange("note", event.target.value)}
        />
      </div>
      <div className="employee-form-field">
        <label htmlFor="hr-status">Status</label>
        <SearchableNativeSelect
          id="hr-status"
          value={form.status}
          onChange={(event) => onChange("status", event.target.value)}
        >
          <option value="">Select status</option>
          <option value="approved">Approved</option>
          <option value="pending">Pending</option>
          <option value="declined">Declined</option>
        </SearchableNativeSelect>
      </div>
    </>
  );
}

/** Shows every entered value in the final review step. */
/** Provides the single save action for the flat form. */
function HrSettingFormFooter({ edit, saving, loaded }) {
  return (
    <footer className="employee-form-footer">
      <button
        type="submit"
        className="employee-button primary"
        disabled={saving || !loaded}
      >
        {saving ? "Saving…" : edit ? "Update setting" : "Create setting"}
      </button>
    </footer>
  );
}

/** Loads saved values, validates the current step, and submits create/update. */
function HrSettingForm({ id }) {
  const edit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(blank);
  const [loaded, setLoaded] = useState(!edit);
  const [loading, setLoading] = useState(edit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  // Load existing fields for edit mode and ignore responses after leaving this route.
  useEffect(() => {
    if (!edit) return undefined;
    let active = true;
    setLoading(true);
    setError("");
    new HrSettingService()
      .getOne(id)
      .then((row) => {
        if (!row?.id) throw new Error();
        if (active) {
          setForm({
            ...blank(),
            ...Object.fromEntries(
              Object.keys(blank()).map((key) => [key, row[key] ?? ""])
            ),
          });
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) setError("Unable to load HR setting. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [edit, id, retry]);

  // Update one field without dropping the other form values.
  const change = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));

  // Validate all required rates and save the record in one submit.
  async function submit(event) {
    event.preventDefault();
    if (saving || !loaded) return;
    if (numericFields.some(([key]) => form[key] === "") || !form.goDate) {
      setError("Complete all required HR setting values.");
      return;
    }

    setSaving(true);
    setError("");
    const payload = new FormData();
    Object.entries(form).forEach(([key, value]) => payload.append(key, value));
    if (edit) payload.append("_method", "PATCH");
    try {
      const service = new HrSettingService();
      if (edit) await service.update(id, payload);
      else await service.create(payload);
      toast.success(edit ? "HR setting updated." : "HR setting added.");
      navigate("/hrsetting");
    } catch (cause) {
      const messages = Object.values(
        cause?.response?.data?.errors || {}
      ).flat();
      setError(
        messages.join(" ") ||
          cause?.response?.data?.message ||
          "Unable to save HR setting. Please retry."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="employee-form-page hr-setting-form">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "EDIT HR SETTING" : "ADD HR SETTING"}</h1>
          <p>Configure organization rates and HR policy defaults.</p>
        </div>
        <Link className="employee-button back-arrow-button" to="/hrsetting">
          <Icon icon="heroicons:arrow-left" />
          Back
        </Link>
      </header>
      <div className="employee-form-layout employee-form-flat">
        <section className="employee-form-content">
          <header>
            <h2>HR setting details</h2>
            <p>Configure organization rates and policy defaults.</p>
          </header>
          {error && (
            <div role="alert" className="employee-error">
              {error}
              {edit && !loaded && (
                <button
                  type="button"
                  onClick={() => setRetry((value) => value + 1)}
                >
                  Retry
                </button>
              )}
            </div>
          )}
          {loading ? (
            <p role="status">Loading HR setting…</p>
          ) : (
            <Renderer
              permissions={[
                edit
                  ? permissions.hrSetting.update
                  : permissions.hrSetting.create,
              ]}
            >
              <form onSubmit={submit}>
                <fieldset disabled={saving || !loaded}>
                  <div className="employee-form-fields">
                    <HrNumericFields
                      fields={numericFields.slice(0, 5)}
                      form={form}
                      onChange={change}
                    />
                    <HrBenefitsFields form={form} onChange={change} />
                  </div>
                  <HrSettingFormFooter
                    edit={edit}
                    saving={saving}
                    loaded={loaded}
                  />
                </fieldset>
              </form>
            </Renderer>
          )}
        </section>
      </div>
    </div>
  );
}

/** Resets form state if navigation switches between add and edit routes. */
export default function HrSettingFormPage() {
  const { id } = useParams();
  return <HrSettingForm key={id || "new"} id={id} />;
}
