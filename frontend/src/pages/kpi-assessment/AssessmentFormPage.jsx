import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ReactSelect from "react-select";
import { toast } from "react-toastify";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import KPIAssessmentService from "@/services/KPIAssessmentService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import DepartmentService from "@/services/DepartmentService";
import KPIQuestionService from "@/services/KPIQuestionService";
import { months, years } from "../bazar/mealCostFields";

import {
  empty,
  audiences,
  frequencies,
  questionFor,
  validate,
  payload,
} from "./assessmentFields";
import "./Assessment.css";

function splitAssessmentPeriod(input) {
  const period = String(input || "").trim();
  const numeric = period.match(/^(\d{4})[-/](\d{1,2})(?:[-/]\d{1,2})?$/);
  if (numeric) {
    return { year: numeric[1], month: String(Number(numeric[2])) };
  }

  const named = period.match(/^([a-z]+)\s+(\d{4})$/i);
  if (named) {
    const month = months.find(
      (option) => option.label.toLowerCase() === named[1].toLowerCase()
    );
    if (month) return { year: named[2], month: month.value };
  }

  return { year: "", month: "" };
}

export default function AssessmentFormPage() {
  const { id } = useParams();
  return <Form key={id || "new"} id={id} />;
}
function Form({ id }) {
  const edit = !!id,
    navigate = useNavigate(),
    running = useRef(false),
    [form, setForm] = useState(empty),
    [sectors, setSectors] = useState([]),
    [departments, setDepartments] = useState([]),
    [employees, setEmployees] = useState([]),
    [loading, setLoading] = useState(true),
    [loaded, setLoaded] = useState(false),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0),
    [balance, setBalance] = useState(null),
    [balanceError, setBalanceError] = useState(""),
    [balanceRetry, setBalanceRetry] = useState(0);
  const [questions, setQuestions] = useState([]),
    [questionLoading, setQuestionLoading] = useState(false),
    [questionError, setQuestionError] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      new SectorService().getSecList(),
      new DepartmentService().getAll(),
      edit ? new KPIAssessmentService().getOne(id) : Promise.resolve(null),
    ])
      .then(([sec, dep, row]) => {
        if (!active) return;
        if (edit && !row?.id) throw Error();
        setSectors(
          (sec || []).map((r) => ({
            label: sectorLabel(r),
            value: r.id,
            code: r.sectorCode,
          }))
        );
        setDepartments(
          (dep || []).map((r) => ({ label: r.name, value: r.id }))
        );
        if (row) {
          const period = splitAssessmentPeriod(row.month);
          setForm({
            ...empty(),
            ...row,
            sectorId: row.sector?.id ?? row.sectorId ?? "",
            departmentId: row.department?.id ?? row.departmentId ?? "",
            ...period,
          });
        }
        setLoaded(true);
      })
      .catch(() => {
        if (active) setError("Unable to load assessment form. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, edit, retry]);
  useEffect(() => {
    let active = true;
    setQuestions([]);
    setQuestionError("");
    if (!form.departmentId || !form.assessmentFor) {
      setQuestionLoading(false);
      return;
    }
    setQuestionLoading(true);
    new KPIQuestionService()
      .getAll(
        form.departmentId,
        "",
        form.assessmentFor.startsWith("performance")
          ? "For Performance Question"
          : "For KPI Question",
        questionFor(form.assessmentFor)
      )
      .then((data) => {
        if (active) setQuestions(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setQuestionError("Unable to load matching questions.");
      })
      .finally(() => {
        if (active) setQuestionLoading(false);
      });
    return () => {
      active = false;
    };
  }, [form.departmentId, form.assessmentFor, retry]);
  const update = (key, v) => setForm((old) => ({ ...old, [key]: v }));
  const choices = {
    sectorId: sectors,
    departmentId: departments,
    assessmentFor: audiences,
    weeklyOrMonthly: frequencies,
    month: months,
    year: years,
  };
  const groups = [
    [
      ["name", "Assessment name"],
      ["sectorId", "Sector"],
      ["departmentId", "Department"],
      ["assessmentFor", "Assessment for"],
    ],
    [
      ["weeklyOrMonthly", "Frequency"],
      ["month", "Month"],
      ["year", "Year"],
      ["totalMark", "Total marks"],
    ],
  ];
  async function submit(event) {
    event.preventDefault();
    const message = validate(form);
    if (message) {
      setError(message);
      return;
    }
    setError("");
    if (running.current || !loaded) return;
    running.current = true;
    setSaving(true);
    try {
      const svc = new KPIAssessmentService();
      if (edit) await svc.update(id, payload(form, true));
      else await svc.create(payload(form));
      toast.success(edit ? "Assessment updated" : "Assessment created");
      navigate("/kpi-assessments");
    } catch (cause) {
      setError(
        Object.values(cause?.response?.data?.errors || {})
          .flat()
          .join(" ") ||
          cause?.response?.data?.message ||
          "Unable to save assessment."
      );
    } finally {
      running.current = false;
      setSaving(false);
    }
  }
  return (
    <div className="employee-form-page assessment-form assessment-flat-form">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "Edit KPI assessment" : "Add KPI assessment"}</h1>
          <p>Set the assessment scope, period and scoring details.</p>
        </div>
        <Link className="employee-button back-arrow-button" to="/kpi-assessments">
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>
      <section className="employee-form-content assessment-flat-content">
        <header>
          <h2>Assessment details</h2>
          <p>Choose the audience and period to load matching questions.</p>
        </header>
        {error && (
          <div role="alert" className="employee-error">
            {error}
            {!loaded && (
              <button type="button" onClick={() => setRetry((n) => n + 1)}>
                Retry
              </button>
            )}
          </div>
        )}
        {loading ? (
          <p role="status">Loading assessment form…</p>
        ) : (
          <Renderer
            permissions={[
              edit
                ? permissions.assessment.update
                : permissions.assessment.create,
            ]}
          >
            <form onSubmit={submit}>
              <fieldset disabled={saving || !loaded}>
                {groups.map((fields, groupIndex) => (
                  <section className="assessment-form-section" key={groupIndex}>
                    <h3>
                      {groupIndex === 0 ? "Assessment scope" : "Period & marks"}
                    </h3>
                    <div className="employee-form-fields">
                      {fields.map(([key, label]) => {
                        let options = choices[key] || [];
                        if (
                          form[key] &&
                          choices[key] &&
                          !options.some(
                            (option) => String(option.value) === String(form[key])
                          )
                        )
                          options = [
                            ...options,
                            { value: form[key], label: String(form[key]) },
                          ];
                        return (
                          <div className="employee-form-field" key={key}>
                            <label htmlFor={"assessment-" + key}>
                              {label} *
                            </label>
                            {choices[key] ? (
                              <ReactSelect
                                inputId={"assessment-" + key}
                                className="react-select"
                                classNamePrefix="select"
                                options={options}
                                value={
                                  options.find(
                                    (option) =>
                                      String(option.value) === String(form[key])
                                  ) || null
                                }
                                onChange={(option) =>
                                  update(key, option?.value ?? "")
                                }
                                isSearchable
                                isDisabled={saving}
                              />
                            ) : (
                              <input
                                placeholder={getInputPlaceholder({
                                  label: [label, "*"],
                                  id: "assessment-" + key,
                                  type: key === "name" ? "text" : "number",
                                })}
                                id={"assessment-" + key}
                                type={key === "name" ? "text" : "number"}
                                min="0"
                                step="any"
                                value={form[key]}
                                onChange={(event) =>
                                  update(key, event.target.value)
                                }
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ))}
                <section className="assessment-questions">
                  <h3>Matching questions ({questions.length})</h3>
                  {questionLoading ? (
                    <p role="status">Loading questions…</p>
                  ) : questionError ? (
                    <p role="alert">{questionError}</p>
                  ) : questions.length ? (
                    questions.map((question) => (
                      <p key={question.id}>
                        {question.question} · {question.perQueMark ?? "—"} marks
                      </p>
                    ))
                  ) : (
                    <p>
                      No matching questions. Select department and audience to
                      preview questions.
                    </p>
                  )}
                </section>
                <footer className="employee-form-footer">
                  <span />
                  <button
                    type="submit"
                    className="employee-button primary"
                    disabled={saving || !loaded}
                  >
                    {saving
                      ? "Saving…"
                      : edit
                        ? "Update assessment"
                        : "Create assessment"}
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
