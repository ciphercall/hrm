import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ReactSelect from "react-select";
import { toast } from "react-toastify";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import ShiftService from "@/services/ShiftService";
import DepartmentService from "@/services/DepartmentService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./Shift.css";
export default function ShiftFormPage() {
  const { id } = useParams();
  return <ShiftForm key={id || "new"} id={id} />;
}
function ShiftForm({ id }) {
  const edit = Boolean(id),
    navigate = useNavigate(),
    [form, setForm] = useState({
      shiftName: "",
      departmentId: "",
      sectorId: "",
      startTime: "",
      endTime: "",
    }),
    [departments, setDepartments] = useState([]),
    [sectors, setSectors] = useState([]),
    [loaded, setLoaded] = useState(!edit),
    [loading, setLoading] = useState(edit),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.all([
      new DepartmentService().getAll(),
      new SectorService().getAll(),
    ])
      .then(([deps, secs]) => {
        if (active) {
          setDepartments(
            (Array.isArray(deps) ? deps : []).map((row) => ({
              value: String(row.id),
              label: row.name || `Department ${row.id}`,
            }))
          );
          setSectors(
            (Array.isArray(secs) ? secs : []).map((row) => ({
              value: String(row.id),
              label: sectorLabel(row),
              code: row.sectorCode,
            }))
          );
        }
      })
      .catch(() => {
        if (active)
          setError(
            "Unable to load department and sector options. Retry to continue."
          );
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
    new ShiftService()
      .getOne(id)
      .then((row) => {
        if (!row?.id) throw new Error();
        if (active) {
          setForm({
            shiftName: row.shiftName || "",
            departmentId: String(row.department?.id ?? row.departmentId ?? ""),
            sectorId: String(row.sector?.id ?? row.sectorId ?? ""),
            startTime: String(row.startTime || "").slice(0, 5),
            endTime: String(row.endTime || "").slice(0, 5),
          });
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) setError("Unable to load shift details. Please retry.");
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
      !form.shiftName.trim() ||
      !form.sectorId ||
      !form.startTime ||
      !form.endTime
    ) {
      setError("Complete the required shift information.");
      return;
    }
    setSaving(true);
    setError("");
    const payload = new FormData();
    payload.append("shiftName", form.shiftName.trim());
    payload.append("departmentId", form.departmentId);
    payload.append("sectorId", form.sectorId);
    payload.append("startTime", form.startTime);
    payload.append("endTime", form.endTime);
    if (edit) payload.append("_method", "PATCH");
    try {
      const service = new ShiftService();
      if (edit) await service.update(id, payload);
      else await service.create(payload);
      toast.success(edit ? "Shift updated." : "Shift added.");
      navigate("/shifts");
    } catch (cause) {
      const messages = Object.values(
        cause?.response?.data?.errors || {}
      ).flat();
      setError(
        messages.join(" ") ||
          cause?.response?.data?.message ||
          "Unable to save shift. Please retry."
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="employee-form-page employee-form-flat shift-form">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "EDIT SHIFT" : "ADD SHIFT"}</h1>
          <p>Manage shift name, assignment and working hours.</p>
        </div>
        <Link className="employee-button back-arrow-button" to="/shifts">
          <Icon icon="heroicons:arrow-left" />
          Back
        </Link>
      </header>
        <section className="employee-form-content">
          <header>
            <h2>Shift details</h2>
            <p>Set the shift name, department, sector and working hours.</p>
          </header>
          {error && (
            <div role="alert" className="employee-error">
              {error}
              {!loaded && edit && (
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
            <p role="status">Loading shift…</p>
          ) : (
            <Renderer
              permissions={[
                edit ? permissions.shift.update : permissions.shift.create,
              ]}
            >
              <form onSubmit={submit}>
                <fieldset disabled={saving || !loaded}>
                  <div className="employee-form-fields">
                    <>
                        <div className="employee-form-field">
                          <label htmlFor="shift-name">Shift name *</label>
                          <input
                            id="shift-name"
                            placeholder="Enter shift name"
                            value={form.shiftName}
                            onChange={(e) =>
                              change("shiftName", e.target.value)
                            }
                            required
                          />
                        </div>
                        <div className="employee-form-field">
                          <label htmlFor="shift-department">Department</label>
                          <ReactSelect
                            inputId="shift-department"
                            className="shift-select"
                            classNamePrefix="shift-select"
                            options={departments}
                            value={
                              departments.find(
                                (option) =>
                                  option.value === String(form.departmentId)
                              ) || null
                            }
                            onChange={(option) =>
                              change("departmentId", option?.value || "")
                            }
                            placeholder="Select department"
                            isSearchable
                            isClearable
                          />
                        </div>
                        <div className="employee-form-field">
                          <label htmlFor="shift-sector">Sector *</label>
                          <ReactSelect
                            inputId="shift-sector"
                            className="shift-select"
                            classNamePrefix="shift-select"
                            options={sectors}
                            value={
                              sectors.find(
                                (option) =>
                                  option.value === String(form.sectorId)
                              ) || null
                            }
                            onChange={(option) =>
                              change("sectorId", option?.value || "")
                            }
                            placeholder="Select sector"
                            isSearchable
                          />
                        </div>
                    </>
                    <>
                        <div className="employee-form-field">
                          <label htmlFor="shift-start">Start time *</label>
                          <input
                            id="shift-start"
                            type="time"
                            value={form.startTime}
                            onChange={(e) =>
                              change("startTime", e.target.value)
                            }
                            required
                          />
                        </div>
                        <div className="employee-form-field">
                          <label htmlFor="shift-end">End time *</label>
                          <input
                            id="shift-end"
                            type="time"
                            value={form.endTime}
                            onChange={(e) => change("endTime", e.target.value)}
                            required
                          />
                        </div>
                    </>
                  </div>
                  <footer className="employee-form-footer">
                    <div>
                      <button
                        className="employee-button primary"
                        type="submit"
                        disabled={saving || !loaded}
                      >
                        {saving ? "Saving…" : edit ? "Update shift" : "Create shift"}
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
