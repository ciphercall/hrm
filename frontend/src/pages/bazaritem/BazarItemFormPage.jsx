import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ReactSelect from "react-select";
import { toast } from "react-toastify";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import BazarItemService from "@/services/BazarItemService";
import { Back } from "../bazar/BazarCommon";
import { itemUnits } from "./itemFields";
import "../employees/css/Employees.css";
import "../bazar/Bazar.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./BazarItem.css";

export default function BazarItemFormPage({
  modal = false,
  recordId,
  onSuccess,
}) {
  const { id: routeId } = useParams();
  const id = modal ? recordId : routeId;
  return <Form key={id || "new"} id={id} modal={modal} onSuccess={onSuccess} />;
}

function Form({ id, modal, onSuccess }) {
  const edit = !!id,
    navigate = useNavigate(),
    running = useRef(false),
    [form, setForm] = useState({ itemName: "", unit: "", note: "" }),
    [loading, setLoading] = useState(edit),
    [loaded, setLoaded] = useState(!edit),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!edit) return;
    let active = true;
    setLoading(true);
    new BazarItemService()
      .getOne(id)
      .then((row) => {
        if (!row?.id) throw Error();
        if (active) {
          setForm({
            itemName: row.itemName || "",
            unit: row.unit || "",
            note: row.note || "",
          });
          setLoaded(true);
          setError("");
        }
      })
      .catch(() => {
        if (active) setError("Unable to load item. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [edit, id, retry]);

  const options =
    form.unit && !itemUnits.some((option) => option.value === form.unit)
      ? [...itemUnits, { label: form.unit, value: form.unit }]
      : itemUnits;

  async function submit(event) {
    event.preventDefault();
    if (!form.itemName.trim() || !form.unit) {
      setError("Item name and unit are required.");
      return;
    }
    if (running.current || !loaded) return;
    running.current = true;
    setError("");
    setSaving(true);
    try {
      const payload = new FormData();
      Object.entries(form).forEach(([key, value]) =>
        payload.append(key, key === "itemName" ? value.trim() : value)
      );
      if (edit) payload.append("_method", "PATCH");
      const service = new BazarItemService();
      if (edit) await service.update(id, payload);
      else await service.create(payload);
      toast.success(edit ? "Item updated" : "Item created");
      if (onSuccess) onSuccess();
      else navigate("/bazaritem");
    } catch (cause) {
      setError(
        Object.values(cause?.response?.data?.errors || {})
          .flat()
          .join(" ") ||
          cause?.response?.data?.message ||
          "Unable to save item."
      );
    } finally {
      running.current = false;
      setSaving(false);
    }
  }

  return (
    <div
      className={`employee-form-page bazar-item-form-page${
        modal ? " bazar-item-modal-form" : ""
      }`}
    >
      {!modal && (
        <header className="employee-page-heading">
          <div>
            <h1>{edit ? "Edit bazar item" : "Add bazar item"}</h1>
            <p>Set the item name, unit and any helpful note.</p>
          </div>
          <Back to="/bazaritem" />
        </header>
      )}
      <div className="employee-form-layout">
        <section className="employee-form-content">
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
          {loading ? (
            <p role="status">Loading item…</p>
          ) : (
            <Renderer
              permissions={[
                edit
                  ? permissions.bazarItem.update
                  : permissions.bazarItem.create,
              ]}
            >
              <form onSubmit={submit}>
                <fieldset disabled={saving || !loaded}>
                  <div className="employee-form-fields">
                    <div className="employee-form-field">
                      <label htmlFor="item-name">Item name *</label>
                      <input
                        placeholder={getInputPlaceholder({
                          label: "Item name",
                          id: "item-name",
                        })}
                        id="item-name"
                        value={form.itemName}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            itemName: event.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className="employee-form-field">
                      <label htmlFor="item-unit">Unit *</label>
                      <ReactSelect
                        inputId="item-unit"
                        className="react-select"
                        classNamePrefix="select"
                        options={options}
                        value={
                          options.find(
                            (option) => option.value === form.unit
                          ) || null
                        }
                        onChange={(option) =>
                          setForm((current) => ({
                            ...current,
                            unit: option?.value || "",
                          }))
                        }
                        isSearchable
                        isDisabled={saving}
                      />
                    </div>
                    <div className="employee-form-field">
                      <label htmlFor="item-note">Note</label>
                      <textarea
                        placeholder={getInputPlaceholder({
                          label: "Note",
                          id: "item-note",
                          type: "textarea",
                        })}
                        id="item-note"
                        rows={3}
                        value={form.note}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            note: event.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>
                  <footer className="employee-form-footer">
                    <button
                      type="submit"
                      className="employee-button primary"
                      disabled={saving || !loaded}
                    >
                      {saving
                        ? "Saving…"
                        : edit
                          ? "Update item"
                          : "Create item"}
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
