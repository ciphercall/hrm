import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import React, { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import AttendanceWorkflowService from "@/services/AttendanceWorkflowService";
import Icon from "@/components/ui/Icon";
import SupervisorEmployeeSelect from "./components/SupervisorEmployeeSelect";
import {
  assignmentPayload,
  employeeOptions,
  validateAssignment,
} from "./supervisorFields";
import { apiError } from "./attendanceRequestFields";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
// ধাপের validation ও API submit flow form page-এ অক্ষুণ্ণ রাখা হয়েছে।
export default function SupervisorAssignmentForm({
  sectors,
  initialSector = "",
  onBack,
  onSaved,
}) {
  const [form, setForm] = useState({
      sectorId: initialSector,
      leaderEmployeeId: "",
      subordinateEmployeeIds: [],
      note: "",
    }),
    [options, setOptions] = useState({ data: [] }),
    [loading, setLoading] = useState(false),
    [loaded, setLoaded] = useState(false),
    [error, setError] = useState(""),
    [saving, setSaving] = useState(false),
    [retry, setRetry] = useState(0);
  const running = useRef(false);
  useEffect(() => {
    setOptions({ data: [] });
    setLoaded(false);
    setError("");
    if (!form.sectorId) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    new AttendanceWorkflowService()
      .getSupervisorOptions(
        { sectorId: form.sectorId },
        { signal: controller.signal }
      )
      .then((data) => {
        if (!controller.signal.aborted) {
          if (!Array.isArray(data?.data))
            throw Error("Invalid employee options response.");
          setOptions(data);
          setLoaded(true);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted)
          setError(apiError(err, "Unable to load sector employees."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [form.sectorId, retry]);
  const people = employeeOptions(options),
    assigned = new Set(
      (options.meta?.assignedSubordinateEmployeeIds || []).map(String)
    );
  const leaderOptions = people;
  const subordinateOptions = people.filter(
    (option) =>
      option.value !== form.leaderEmployeeId && !assigned.has(option.value)
  );
  const sectorOptions = sectors;
  const changeSector = (value) => {
    setForm((current) => ({
      ...current,
      sectorId: value,
      leaderEmployeeId: "",
      subordinateEmployeeIds: [],
    }));
  };
  const submit = async (event) => {
    event.preventDefault();
    if (running.current || loading || !loaded) return;
    const message = validateAssignment(form, options);
    if (message) {
      setError(message);
      return;
    }
    running.current = true;
    setSaving(true);
    setError("");
    try {
      await new AttendanceWorkflowService().createSupervisorAssignment(
        assignmentPayload(form)
      );
      toast.success("Team leader assignments saved successfully.");
      onSaved();
    } catch (err) {
      setError(apiError(err, "Unable to save assignments."));
    } finally {
      running.current = false;
      setSaving(false);
    }
  };
  return (
    <div className="employee-form-page supervisor-workspace">
      <header className="employee-page-heading">
        <div>
          <h1>Add supervisor assignment</h1>
          <p>Set the reporting line for attendance approvals.</p>
        </div>
        <button
          type="button"
          className="employee-button back-arrow-button"
          onClick={onBack}
          disabled={saving}
        >
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </button>
      </header>
      <div className="employee-form-layout supervisor-flat-layout">
        <section className="employee-form-content">
          <header>
            <h2>Assignment details</h2>
            <p>Choose a sector, team leader and the employees they supervise.</p>
          </header>
          {error && (
            <div role="alert" className="employee-error">
              {error}
              {!loaded && form.sectorId && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setRetry((current) => current + 1)}
                >
                  Retry employees
                </button>
              )}
            </div>
          )}
          {loading && <p role="status">Loading sector employees…</p>}
          <form onSubmit={submit}>
            <fieldset disabled={saving}>
              <div className="employee-form-fields supervisor-form-fields">
                <SupervisorEmployeeSelect
                  id="supervisor-sector"
                  label="Sector"
                  value={form.sectorId}
                  items={sectorOptions}
                  onChange={changeSector}
                  saving={saving}
                  loaded={loaded}
                  loading={loading}
                />
                <SupervisorEmployeeSelect
                  id="supervisor-leader"
                  label="Team leader"
                  value={form.leaderEmployeeId}
                  items={leaderOptions}
                  saving={saving}
                  loaded={loaded}
                  loading={loading}
                  onChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      leaderEmployeeId: value,
                      subordinateEmployeeIds:
                        current.subordinateEmployeeIds.filter(
                          (id) => id !== value
                        ),
                    }))
                  }
                />
                <SupervisorEmployeeSelect
                  id="supervisor-subordinates"
                  label="Subordinates"
                  value={form.subordinateEmployeeIds}
                  items={subordinateOptions}
                  saving={saving}
                  loaded={loaded}
                  loading={loading}
                  onChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      subordinateEmployeeIds: value,
                    }))
                  }
                  isMulti
                />
                <div className="employee-form-field">
                  <label htmlFor="supervisor-note">Note</label>
                  <textarea
                    placeholder={getInputPlaceholder({
                      label: "Note",
                      id: "supervisor-note",
                      type: "textarea",
                    })}
                    id="supervisor-note"
                    value={form.note}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        note: event.target.value,
                      }))
                    }
                    rows={3}
                  />
                </div>
              </div>
              <p className="supervisor-hint">
                {form.subordinateEmployeeIds.length} selected · {subordinateOptions.length} available
              </p>
              <footer className="employee-form-footer">
                <span>Select one or more available subordinates for the team leader.</span>
                <button
                  type="submit"
                  className="employee-button primary"
                  disabled={loading || !loaded || saving}
                >
                  {saving ? "Saving…" : "Save assignments"}
                  <Icon icon="heroicons:arrow-right" />
                </button>
              </footer>
            </fieldset>
          </form>
        </section>
      </div>
    </div>
  );
}
