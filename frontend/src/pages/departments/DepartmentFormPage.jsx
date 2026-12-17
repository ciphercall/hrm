import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import DepartmentService from "@/services/DepartmentService";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./Department.css";

const initialForm = () => ({
  name: "",
  depLocation: "",
  description: "",
  status: "",
});

export default function DepartmentFormPage() {
  const { id } = useParams();
  return <DepartmentForm key={id || "new"} id={id} />;
}

function DepartmentForm({ id }) {
  const edit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [loaded, setLoaded] = useState(!edit);
  const [loading, setLoading] = useState(edit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!edit) return undefined;
    let active = true;
    setLoading(true);
    setError("");
    new DepartmentService()
      .getOne(id)
      .then((row) => {
        if (!row?.id) throw new Error("Department not found.");
        if (active) {
          setForm({
            name: row.name || "",
            depLocation: row.depLocation || "",
            description: row.description || "",
            status: row.status || "",
          });
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active)
          setError("Unable to load department details. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [edit, id, retry]);

  const change = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));
  async function submit(event) {
    event.preventDefault();
    if (saving || !loaded) return;
    if (!form.name.trim()) {
      setError("Enter a department name.");
      return;
    }
    setSaving(true);
    setError("");
    const payload = new FormData();
    payload.append("name", form.name.trim());
    payload.append("depLocation", form.depLocation.trim());
    payload.append("description", form.description.trim());
    if (form.status) payload.append("status", form.status);
    if (edit) payload.append("_method", "PATCH");
    try {
      const service = new DepartmentService();
      if (edit) await service.update(id, payload);
      else await service.create(payload);
      toast.success(edit ? "Department updated." : "Department added.");
      navigate("/departments");
    } catch (cause) {
      const messages = Object.values(
        cause?.response?.data?.errors || {}
      ).flat();
      setError(
        messages.join(" ") ||
          cause?.response?.data?.message ||
          "Unable to save department. Please retry."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="employee-form-page department-form">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "EDIT DEPARTMENT" : "ADD DEPARTMENT"}</h1>
          <p>Manage department identity, location and description.</p>
        </div>
        <Link className="employee-button back-arrow-button" to="/departments">
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>
      <section className="employee-form-content department-form-content">
          <header>
            <h2>Department details</h2>
            <p>Set the department name, location, description and status.</p>
          </header>
          {error && (
            <div className="employee-error" role="alert">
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
            <p role="status">Loading department…</p>
          ) : (
            <Renderer
              permissions={[
                edit
                  ? permissions.department.update
                  : permissions.department.create,
              ]}
            >
              <form onSubmit={submit}>
                <fieldset disabled={saving || !loaded}>
                  <div className="employee-form-fields">
                    <div className="employee-form-field">
                      <label htmlFor="department-name">Department name *</label>
                      <input
                        id="department-name"
                        placeholder="Enter department name"
                        value={form.name}
                        onChange={(event) => change("name", event.target.value)}
                        required
                      />
                    </div>
                    <div className="employee-form-field">
                      <label htmlFor="department-location">Location</label>
                      <input
                        id="department-location"
                        placeholder="Enter department location"
                        value={form.depLocation}
                        onChange={(event) =>
                          change("depLocation", event.target.value)
                        }
                      />
                    </div>
                    <div className="employee-form-field">
                      <label htmlFor="department-status">Status</label>
                      <SearchableNativeSelect
                        id="department-status"
                        value={form.status}
                        onChange={(event) => change("status", event.target.value)}
                      >
                        <option value="">Select status</option>
                        <option value="approved">Approved</option>
                        <option value="declined">Declined</option>
                      </SearchableNativeSelect>
                    </div>
                    <div className="employee-form-field department-description-field">
                      <label htmlFor="department-description">Description</label>
                      <textarea
                        id="department-description"
                        rows={3}
                        placeholder="Enter department description"
                        value={form.description}
                        onChange={(event) =>
                          change("description", event.target.value)
                        }
                      />
                    </div>
                  </div>
                  <footer className="employee-form-footer">
                    <button
                      className="employee-button primary"
                      type="submit"
                      disabled={saving || !loaded}
                    >
                      {saving
                        ? "Saving…"
                        : edit
                          ? "Update department"
                          : "Create department"}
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
