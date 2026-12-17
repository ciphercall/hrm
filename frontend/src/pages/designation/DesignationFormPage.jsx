import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import ReactSelect from "react-select";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import DesignationService from "@/services/DesignationService";
import DepartmentService from "@/services/DepartmentService";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./Designation.css";

const facilities = [
  ["Officer", "Officer"],
  ["Supervisor", "Supervisor"],
  ["Worker", "Worker"],
  ["HeadOffice", "Head office"],
];
export default function DesignationFormPage() {
  const { id } = useParams();
  return <DesignationForm key={id || "new"} id={id} />;
}
function DesignationForm({ id }) {
  const edit = Boolean(id),
    navigate = useNavigate(),
    [form, setForm] = useState({
      name: "",
      departmentId: "",
      leaveCount: "",
      facilityType: "",
      description: "",
      status: "",
    }),
    [departments, setDepartments] = useState([]),
    [loaded, setLoaded] = useState(!edit),
    [loading, setLoading] = useState(edit),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    new DepartmentService()
      .getAll()
      .then((data) => {
        if (active)
          setDepartments(
            (Array.isArray(data) ? data : []).map((row) => ({
              value: String(row.id),
              label: row.name || `Department ${row.id}`,
            }))
          );
      })
      .catch(() => {
        if (active) setError("Unable to load department options.");
      });
    return () => {
      active = false;
    };
  }, [retry]);
  useEffect(() => {
    if (!edit) return undefined;
    let active = true;
    setLoading(true);
    setError("");
    new DesignationService()
      .getOne(id)
      .then((row) => {
        if (!row?.id) throw new Error();
        if (active) {
          setForm({
            name: row.name || "",
            departmentId: String(row.department?.id ?? row.departmentId ?? ""),
            leaveCount: row.leaveCount ?? "",
            facilityType: row.facilityType || "",
            description: row.description || "",
            status: row.status || "",
          });
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active)
          setError("Unable to load designation details. Please retry.");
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
    if (
      !form.name.trim() ||
      !form.departmentId ||
      form.leaveCount === "" ||
      !form.facilityType
    ) {
      setError("Complete the required designation fields.");
      return;
    }
    setSaving(true);
    setError("");
    const payload = new FormData();
    payload.append("name", form.name.trim());
    payload.append("departmentId", form.departmentId);
    payload.append("leaveCount", form.leaveCount);
    payload.append("facilityType", form.facilityType);
    payload.append("description", form.description.trim());
    if (form.status) payload.append("status", form.status);
    if (edit) payload.append("_method", "PATCH");
    try {
      const service = new DesignationService();
      if (edit) await service.update(id, payload);
      else await service.create(payload);
      toast.success(edit ? "Designation updated." : "Designation added.");
      navigate("/designations");
    } catch (cause) {
      const messages = Object.values(
        cause?.response?.data?.errors || {}
      ).flat();
      setError(
        messages.join(" ") ||
          cause?.response?.data?.message ||
          "Unable to save designation. Please retry."
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="employee-form-page employee-form-flat designation-form">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "EDIT DESIGNATION" : "ADD DESIGNATION"}</h1>
          <p>Manage designation details, department and facility type.</p>
        </div>
        <Link className="employee-button back-arrow-button" to="/designations">
          <Icon icon="heroicons:arrow-left" />
          Back
        </Link>
      </header>
      <section className="employee-form-content designation-form-content">
        <header>
          <h2>Designation details</h2>
          <p>Enter the designation, department and facility information.</p>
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
          <p role="status">Loading designation…</p>
        ) : (
          <Renderer
            permissions={[
              edit
                ? permissions.designation.update
                : permissions.designation.create,
            ]}
          >
            <form onSubmit={submit}>
              <fieldset disabled={saving || !loaded}>
                <div className="employee-form-fields">
                  <div className="employee-form-field">
                    <label htmlFor="designation-name">Designation name *</label>
                    <input
                      id="designation-name"
                      placeholder="Enter designation name"
                      value={form.name}
                      onChange={(e) => change("name", e.target.value)}
                      required
                    />
                  </div>
                  <div className="employee-form-field">
                    <label htmlFor="designation-department">Department *</label>
                    <ReactSelect
                      inputId="designation-department"
                      className="designation-select"
                      classNamePrefix="designation-select"
                      options={departments}
                      value={
                        departments.find(
                          (option) => option.value === String(form.departmentId)
                        ) || null
                      }
                      onChange={(option) =>
                        change("departmentId", option?.value || "")
                      }
                      placeholder="Select department"
                      isSearchable
                      noOptionsMessage={() => "No departments found"}
                    />
                  </div>
                  <div className="employee-form-field">
                    <label htmlFor="designation-leave-count">
                      Leave count days *
                    </label>
                    <input
                      id="designation-leave-count"
                      type="number"
                      min="0"
                      step="1"
                      placeholder="Enter leave days"
                      value={form.leaveCount}
                      onChange={(e) => change("leaveCount", e.target.value)}
                      required
                    />
                  </div>
                  <div className="employee-form-field">
                    <label htmlFor="designation-facility">
                      Facility type *
                    </label>
                    <SearchableNativeSelect
                      id="designation-facility"
                      value={form.facilityType}
                      onChange={(e) => change("facilityType", e.target.value)}
                      required
                    >
                      <option value="">Select facility type</option>
                      {facilities.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </SearchableNativeSelect>
                  </div>
                  <div className="employee-form-field">
                    <label htmlFor="designation-status">Status</label>
                    <SearchableNativeSelect
                      id="designation-status"
                      value={form.status}
                      onChange={(e) => change("status", e.target.value)}
                    >
                      <option value="">Select status</option>
                      <option value="approved">Approved</option>
                      <option value="declined">Declined</option>
                    </SearchableNativeSelect>
                  </div>
                  <div className="employee-form-field designation-description-field">
                    <label htmlFor="designation-description">Description</label>
                    <textarea
                      id="designation-description"
                      rows={3}
                      placeholder="Enter description"
                      value={form.description}
                      onChange={(e) => change("description", e.target.value)}
                    />
                  </div>
                </div>
                <footer className="employee-form-footer">
                  <div>
                    <button
                      className="employee-button primary"
                      type="submit"
                      disabled={saving || !loaded}
                    >
                      {saving
                        ? "Saving…"
                        : edit
                          ? "Update designation"
                          : "Create designation"}
                    </button>
                  </div>
                </footer>
              </fieldset>
            </form>
          </Renderer>
        )}
      </section>
    </div>
  );
}
