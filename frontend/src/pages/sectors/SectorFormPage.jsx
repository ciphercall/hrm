import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ReactSelect from "react-select";
import { toast } from "react-toastify";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import SectorService from "@/services/SectorService";
import { empty, fromSector, validate, payload, text } from "./sectorFields";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./Sector.css";

const groups = [
  { title: "Sector identity", keys: ["name", "isFarm", "isSalesPoint"] },
  { title: "Meal service", keys: ["isMealProvider", "messName", "providerId"] },
  { title: "Description", keys: ["description"] },
];

const fieldLabels = {
  name: "Sector name",
  messName: "Mess name",
  providerId: "Meal provider",
  description: "Description",
};

/** Toggles sector flags and clears meal-provider fields when that mode changes. */
function SectorFlagField({ name, checked, onChange }) {
  const label =
    name === "isFarm"
      ? "Farm"
      : name === "isSalesPoint"
        ? "Sales point"
        : "Meal provider";

  return (
    <div className="sector-toggle-field">
      <span className="sector-toggle-spacer" aria-hidden="true" />
      <label className="sector-toggle">
        <input type="checkbox" checked={checked} onChange={onChange} />
        <span>{label}</span>
      </label>
    </div>
  );
}

/** Renders one editable field in the flat sector form. */
function SectorField({ name, form, providers, updateField, updateMealMode }) {
  if (name.startsWith("is")) {
    return (
      <SectorFlagField
        name={name}
        checked={form[name]}
        onChange={(event) => updateMealMode(name, event.target.checked)}
      />
    );
  }

  const label = fieldLabels[name];
  const required =
    name === "name" || (name === "messName" && form.isMealProvider);
  let control;

  if (name === "providerId") {
    control = (
      <ReactSelect
        inputId="sector-providerId"
        className="react-select"
        classNamePrefix="select"
        isSearchable
        options={providers}
        value={
          providers.find(
            (option) => String(option.value) === String(form.providerId)
          ) || null
        }
        onChange={(option) => updateField("providerId", option?.value || "")}
        placeholder="Select meal provider"
      />
    );
  } else if (name === "description") {
    control = (
      <textarea
        id={`sector-${name}`}
        rows={3}
        placeholder={`Enter ${label.toLowerCase()}`}
        value={form[name]}
        onChange={(event) => updateField(name, event.target.value)}
      />
    );
  } else {
    control = (
      <input
        id={`sector-${name}`}
        type="text"
        placeholder={`Enter ${label.toLowerCase()}`}
        value={form[name]}
        onChange={(event) => updateField(name, event.target.value)}
      />
    );
  }

  return (
    <>
      <label htmlFor={`sector-${name}`}>
        {label}
        {required ? " *" : ""}
      </label>
      {control}
    </>
  );
}

/** Keeps the single create/update action at the end of the flat form. */
function SectorFormFooter({ edit, saving, ready }) {
  return (
    <footer className="employee-form-footer">
      <span />
      <button
        className="employee-button primary"
        type="submit"
        disabled={saving || !ready}
      >
        {saving ? "Saving…" : edit ? "Update sector" : "Create sector"}
      </button>
    </footer>
  );
}

/** Loads sector/provider data, validates the complete form, then saves. */
function SectorForm({ id }) {
  const edit = Boolean(id);
  const navigate = useNavigate();
  const running = useRef(false);
  const [form, setForm] = useState(empty);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(!edit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  // Load provider options and, for edits, the existing sector in one request cycle.
  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      new SectorService().getMealProviders(),
      edit ? new SectorService().getOne(id) : Promise.resolve(null),
    ])
      .then(([options, row]) => {
        if (!active) return;
        if (edit && !row?.id) throw Error();
        setProviders(options || []);
        if (row) setForm(fromSector(row));
        setReady(true);
      })
      .catch(() => {
        if (active) setError("Unable to load sector form. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, edit, retry]);

  // Update a single field while keeping the rest of the current form intact.
  const updateField = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));

  // Changing meal-provider mode clears fields that belong to the previous mode.
  const updateMealMode = (key, value) =>
    setForm((current) => ({
      ...current,
      [key]: value,
      ...(key === "isMealProvider" ? { providerId: "", messName: "" } : {}),
    }));

  // Validate all values before saving.
  async function submit(event) {
    event.preventDefault();
    const validationMessage = validate(form);
    if (validationMessage) {
      setError(validationMessage);
      return;
    }
    if (running.current) return;

    running.current = true;
    setSaving(true);
    setError("");
    try {
      const service = new SectorService();
      if (edit) await service.update(id, payload(form, true));
      else await service.create(payload(form));
      toast.success(edit ? "Sector updated" : "Sector created");
      navigate("/sectors");
    } catch (cause) {
      const fieldErrors = Object.values(cause?.response?.data?.errors || {})
        .flat()
        .join(" ");
      setError(
        fieldErrors ||
          cause?.response?.data?.message ||
          "Unable to save sector. Please retry."
      );
    } finally {
      running.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="employee-form-page sector-form">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "EDIT SECTOR" : "ADD SECTOR"}</h1>
          <p>Configure sector, meal service and location details.</p>
        </div>
        <Link className="employee-button back-arrow-button" to="/sectors">
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>

      <section className="employee-form-content sector-flat-content">
        <header>
          <h2>Sector details</h2>
          <p>Set the sector identity, meal service and description.</p>
        </header>
        {error && (
          <div role="alert" className="employee-error">
            {error}
            {!ready && (
              <button
                type="button"
                onClick={() => setRetry((current) => current + 1)}
              >
                Retry
              </button>
            )}
          </div>
        )}
        {loading ? (
          <p role="status">Loading sector…</p>
        ) : (
          <Renderer
            permissions={[
              edit ? permissions.sector.update : permissions.sector.create,
            ]}
          >
            <form onSubmit={submit}>
              <fieldset disabled={!ready || saving}>
                {groups.map((group) => (
                  <section className="sector-form-section" key={group.title}>
                    <h3>{group.title}</h3>
                    <div className="employee-form-fields">
                      {group.title === "Sector identity" && (
                        <div className="employee-form-field sector-code-field">
                          <label>Sector code</label>
                          <p className="sector-code-readonly">
                            {edit ? text(form.sectorCode) : "Auto-assigned"}
                          </p>
                          <small className="sector-code-hint">
                            {edit
                              ? "System-managed code shared with connected systems."
                              : "Assigned automatically by HRM when the sector is created."}
                          </small>
                        </div>
                      )}
                      {group.keys
                        .filter(
                          (key) => key !== "messName" || form.isMealProvider
                        )
                        .filter(
                          (key) => key !== "providerId" || !form.isMealProvider
                        )
                        .map((key) => (
                          <div
                            className={`employee-form-field${key === "description" ? " sector-description-field" : ""}`}
                            key={key}
                          >
                            <SectorField
                              name={key}
                              form={form}
                              providers={providers}
                              updateField={updateField}
                              updateMealMode={updateMealMode}
                            />
                          </div>
                        ))}
                    </div>
                  </section>
                ))}
                <SectorFormFooter edit={edit} saving={saving} ready={ready} />
              </fieldset>
            </form>
          </Renderer>
        )}
      </section>
    </div>
  );
}

/** Resets form state whenever the route changes between add and edit. */
export default function SectorFormPage() {
  const { id } = useParams();
  return <SectorForm key={id || "new"} id={id} />;
}
