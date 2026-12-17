import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import HolidayService from "@/services/HolidayService";
import DepartmentService from "@/services/DepartmentService";
import Icon from "@/components/ui/Icon";
import HolidayFormFields from "./components/HolidayFormFields";
import {
  empty,
  fromHoliday,
  holidayPayload,
  types,
  departmentName,
  duration,
} from "./holidayFields";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./Holiday.css";
const groups = [
  {
    title: "Holiday information",
    description: "Name the holiday and choose its type and department.",
    fields: [
      ["holidayName", "Holiday name", "text", true],
      ["holidayType", "Holiday type", "select"],
      ["depHoliday", "Department", "select"],
    ],
  },
  {
    title: "Schedule & description",
    description: "Set the date range and add any notes.",
    fields: [
      ["startDate", "Start date", "date", true],
      ["endDate", "End date", "date", true],
      ["description", "Description", "textarea"],
    ],
  },
  {
    title: "Review & save",
    description: "Check the holiday information before saving.",
    fields: [],
  },
];
export function HolidayFormContent({ id }) {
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
  const [departments, setDepartments] = useState([]),
    [choiceError, setChoiceError] = useState(""),
    [choiceRetry, setChoiceRetry] = useState(0);
  // department select-এর options API থেকে আনে এবং unmount হলে state update থামায়।
  useEffect(() => {
    let active = true;
    new DepartmentService()
      .getAll()
      .then((rows) => {
        if (active) {
          setDepartments(
            (rows || []).map((row) => ({
              value: String(row.id),
              label: row.name,
            }))
          );
          setChoiceError("");
        }
      })
      .catch(() => {
        if (active) setChoiceError("Unable to load departments.");
      });
    return () => {
      active = false;
    };
  }, [choiceRetry]);
  // edit mode-এ পুরোনো holiday আনে; retry ও id বদলালে আবার fetch হয়।
  useEffect(() => {
    if (!edit) return;
    let active = true;
    setReading(true);
    setLoaded(false);
    setError("");
    new HolidayService()
      .getOne(id)
      .then((row) => {
        if (!row?.id) throw Error();
        if (active) {
          setOriginal(row);
          setForm(fromHoliday(row));
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) setError("Unable to load this holiday. Please retry.");
      })
      .finally(() => {
        if (active) setReading(false);
      });
    return () => {
      active = false;
    };
  }, [id, edit, retry]);
  // field বদলালে নতুন value রাখে এবং সেই field-এর validation message মুছে দেয়।
  function change(key, input) {
    setForm((current) => ({ ...current, [key]: input }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }
  // পরের ধাপে যাওয়া বা save করার আগে প্রয়োজনীয় নাম ও date range যাচাই করে।
  function validate() {
    if (!form.holidayName.trim()) {
      setError("Enter a holiday name.");
      return false;
    }
    if (
      !form.startDate ||
      !form.endDate ||
      form.startDate > form.endDate ||
      !duration(form)
    ) {
      setError("End date must be on or after Start date.");
      return false;
    }
    return true;
  }
  // submit-এ step navigation, duplicate-submit protection ও create/update চালায়।
  async function submit(event) {
    event.preventDefault();
    if (running.current || !loaded) return;
    if (!validate()) return;
    running.current = true;
    setSaving(true);
    setError("");
    setErrors({});
    try {
      const service = new HolidayService(),
        payload = holidayPayload(form, edit);
      if (edit) await service.update(id, payload);
      else await service.create(payload);
      toast.success(
        edit ? "Holiday updated successfully" : "Holiday created successfully"
      );
      navigate("/holiday");
    } catch (err) {
      const validation = err?.response?.data?.errors || {};
      setErrors(validation);
      setError(
        err?.response?.data?.message ||
          "Unable to save the holiday. Please retry."
      );
    } finally {
      running.current = false;
      setSaving(false);
    }
  }
  const departmentOptions = [...departments];
  if (
    form.depHoliday &&
    !departmentOptions.some((row) => row.value === form.depHoliday)
  )
    departmentOptions.push({
      value: form.depHoliday,
      label: original ? departmentName(original) : form.depHoliday,
    });
  const typeOptions = [...types];
  if (
    form.holidayType &&
    !typeOptions.some((row) => row.value === form.holidayType)
  )
    typeOptions.push({ value: form.holidayType, label: form.holidayType });
  return (
    <div className="employee-form-page holiday-single-page">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "Edit holiday" : "Add holiday"}</h1>
          <p>Set the holiday scope, dates and description.</p>
        </div>
        <Link className="employee-button back-arrow-button" to="/holiday">
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>
      <div className="employee-form-layout">
        <section className="employee-form-content">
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
                Retry departments
              </button>
            </div>
          )}
          {reading ? (
            <div role="status" className="employee-form-skeleton">
              Loading holiday…
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} />
              ))}
            </div>
          ) : (
            <form onSubmit={submit}>
              <fieldset disabled={saving || !loaded}>
                <HolidayFormFields
                  groups={groups}
                  form={form}
                  change={change}
                  errors={errors}
                  departmentOptions={departmentOptions}
                  typeOptions={typeOptions}
                />
                <footer className="employee-form-footer">
                  <span>
                    {duration(form)
                      ? `${duration(form)} days`
                      : "Choose the holiday dates."}
                  </span>
                  <button
                    type="submit"
                    className="employee-button primary"
                    disabled={saving || !loaded}
                  >
                    {saving
                      ? "Saving…"
                      : edit
                        ? "Update holiday"
                        : "Create holiday"}
                    <Icon icon="heroicons:check" />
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
export default function HolidayForm() {
  const { id } = useParams();
  return <HolidayFormContent key={id || "create"} id={id} />;
}
