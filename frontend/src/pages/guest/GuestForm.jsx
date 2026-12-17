import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import GuestService from "@/services/GuestService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import { sectorLabelOf } from "../../utils/sectorDisplay.js";
import Icon from "@/components/ui/Icon";
import {
  empty,
  fromGuest,
  guestPayload,
  types,
  dateLabel,
  value,
  validateGuest,
} from "./guestFields";
import ReactSelect from "react-select";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./Guest.css";
const groups = [
  {
    title: "Guest information",
    description: "Enter guest identity, sectors and meal preferences.",
    fields: [
      ["guestName", "Guest name", "text", true],
      ["guestPhoneNumber", "Phone number", "tel", true],
      ["guestType", "Guest type", "select", true],
      ["sectorIds", "Sectors", "multi", true],
      ["guestMeal", "Guest meal", "checkbox"],
    ],
  },
  {
    title: "Visit & notes",
    description: "Set arrival and departure dates and add visit information.",
    fields: [
      ["comeFrom", "Come from", "text", true],
      ["comeDate", "Arrival date", "date", true],
      ["goDate", "Departure date", "date", true],
      ["guestDetails", "Guest details", "textarea"],
      ["note", "Note", "textarea"],
    ],
  },
  {
    title: "Review & save",
    description: "Check all guest information before saving.",
    fields: [],
  },
];
export function GuestFormContent({ id }) {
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
  const [sectors, setSectors] = useState([]),
    [choiceError, setChoiceError] = useState(""),
    [choiceRetry, setChoiceRetry] = useState(0);
  useEffect(() => {
    let active = true;
    new SectorService()
      .getSecList()
      .then((rows) => {
        if (active) {
          setSectors(
            (rows || []).map((row) => ({
              value: String(row.id),
              label: sectorLabel(row),
              code: row.sectorCode,
            }))
          );
          setChoiceError("");
        }
      })
      .catch(() => {
        if (active) setChoiceError("Unable to load sectors.");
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
    new GuestService()
      .getOne(id)
      .then((row) => {
        if (!row?.id) throw Error();
        if (active) {
          setOriginal(row);
          setForm(fromGuest(row));
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) setError("Unable to load this guest. Please retry.");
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
    const result = validateGuest(form);
    if (result) {
      setError(result.message);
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
      const service = new GuestService(),
        payload = guestPayload(form, edit);
      if (edit) await service.update(id, payload);
      else await service.create(payload);
      toast.success(
        edit ? "Guest updated successfully" : "Guest created successfully"
      );
      navigate("/guest");
    } catch (err) {
      const validation = err?.response?.data?.errors || {};
      setErrors(validation);
      setError(
        err?.response?.data?.message ||
          "Unable to save the guest. Please retry."
      );
    } finally {
      running.current = false;
      setSaving(false);
    }
  }
  function fallbackSectorOption(id) {
    const match = original?.sectors?.find((row) => String(row.id) === id);
    const label = match ? sectorLabelOf(match) : "";
    return { value: id, label: label || "Sector #" + id };
  }
  const sectorOptions = [...sectors];
  for (const id of form.sectorIds) {
    if (!sectorOptions.some((row) => row.value === id))
      sectorOptions.push(fallbackSectorOption(id));
  }
  const typeOptions = [...types];
  if (
    form.guestType &&
    !typeOptions.some((row) => row.value === form.guestType)
  )
    typeOptions.push({ value: form.guestType, label: form.guestType });
  return (
    <div className="employee-form-page">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "Edit guest" : "Add guest"}</h1>
          <p>
            Enter guest details, visit dates and sectors, then review before
            saving.
          </p>
        </div>
        <Link className="employee-button back-arrow-button" to="/guest">
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>
      <div className="employee-form-layout employee-form-flat">
        <section className="employee-form-content">
          <header>
            <h2>Guest details</h2>
            <p>
              Enter guest identity, visit dates, sectors and meal preferences.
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
                Retry sectors
              </button>
            </div>
          )}
          {reading ? (
            <div role="status" className="employee-form-skeleton">
              Loading guest…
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
                        id: `guest-${key}`,
                        value: form[key],
                        required: !!required,
                        onChange: (event) => change(key, event.target.value),
                        "aria-invalid": !!errors[key],
                      };
                      return (
                        <div
                          key={key}
                          className={`employee-form-field ${type === "textarea" ? "wide" : ""} ${key === "guestDetails" ? "guest-details-field" : ""} ${key === "note" ? "guest-note-field" : ""}`}
                        >
                          <label htmlFor={props.id}>
                            {label}
                            {required ? " *" : ""}
                          </label>
                          {type === "multi" ? (
                            <ReactSelect
                              inputId={props.id}
                              instanceId="guest-sector-select"
                              className="guest-sector-select"
                              classNamePrefix="guest-sector"
                              isMulti
                              isDisabled={saving || !loaded}
                              options={sectorOptions}
                              value={sectorOptions.filter((option) =>
                                form.sectorIds.includes(option.value)
                              )}
                              onChange={(selected) =>
                                change(
                                  "sectorIds",
                                  (selected || []).map((option) => option.value)
                                )
                              }
                              placeholder="Select sectors"
                            />
                          ) : type === "checkbox" ? (
                            <input
                              id={props.id}
                              type="checkbox"
                              checked={form.guestMeal}
                              onChange={(event) =>
                                change("guestMeal", event.target.checked)
                              }
                            />
                          ) : type === "select" ? (
                            <SearchableNativeSelect {...props}>
                              <option value="">Select guest type</option>
                              {typeOptions.map((option) => (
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
                              min={key === "goDate" ? form.comeDate : undefined}
                              max={key === "comeDate" ? form.goDate : undefined}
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
                {edit && (
                  <dl className="guest-review">
                    {[
                      ["Guest name", form.guestName],
                      ["Phone number", form.guestPhoneNumber],
                      ["Guest type", form.guestType],
                      [
                        "Sectors",
                        sectorOptions
                          .filter((row) => form.sectorIds.includes(row.value))
                          .map((row) => row.label)
                          .join(", "),
                      ],
                      ["Guest meal", form.guestMeal ? "Yes" : "No"],
                      ["Come from", form.comeFrom],
                      ["Arrival", dateLabel(form.comeDate)],
                      ["Departure", dateLabel(form.goDate)],
                      ["Guest details", form.guestDetails],
                      ["Note", form.note],
                      ...(edit ? [["Status", form.status]] : []),
                    ].map(([label, input]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value(input)}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                <footer className="employee-form-footer">
                  <button type="submit" className="employee-button primary">
                    {saving
                      ? "Saving…"
                      : edit
                        ? "Update guest"
                        : "Create guest"}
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
export default function GuestForm() {
  const { id } = useParams();
  return <GuestFormContent key={id || "create"} id={id} />;
}
