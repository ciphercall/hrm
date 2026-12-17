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
import KPIQuestionService from "@/services/KPIQuestionService";
import DepartmentService from "@/services/DepartmentService";
import {
  empty,
  types,
  audiences,
  changeType,
  validate,
  payload,
} from "./questionFields";
import "./Questions.css";
export default function QuestionFormPage() {
  const { id } = useParams();
  return <Form key={id || "new"} id={id} />;
}
function Form({ id }) {
  const edit = !!id,
    navigate = useNavigate(),
    running = useRef(false),
    [form, setForm] = useState(empty),
    [departments, setDepartments] = useState([]),
    [loading, setLoading] = useState(true),
    [ready, setReady] = useState(false),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      new DepartmentService().getAll(),
      edit ? new KPIQuestionService().getOne(id) : Promise.resolve(null),
    ])
      .then(([dep, row]) => {
        if (!active) return;
        if (edit && !row?.id) throw Error();
        setDepartments(
          (dep || []).map((r) => ({ label: r.name, value: r.id }))
        );
        if (row)
          setForm({
            ...empty(),
            question: row.question || "",
            department: row.departmentId?.id ?? row.department ?? "",
            kpiOrPerformanceQue: row.kpiOrPerformanceQue || "",
            perQueMark: row.perQueMark ?? "",
            ...Object.fromEntries(
              audiences.map((a) => [a.value, !!Number(row[a.value])])
            ),
          });
        setReady(true);
      })
      .catch(() => {
        if (active) setError("Unable to load question form. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, edit, retry]);
  async function submit(event) {
    event.preventDefault();
    if (running.current || !ready) return;
    const message = validate(form);
    if (message) {
      setError(message);
      return;
    }
    setError("");
    running.current = true;
    setSaving(true);
    try {
      const svc = new KPIQuestionService();
      if (edit) await svc.update(id, payload(form));
      else await svc.create(payload(form));
      toast.success("Question saved successfully.");
      navigate("/kpi-questions");
    } catch (cause) {
      setError(
        Object.values(cause?.response?.data?.errors || {})
          .flat()
          .join(" ") || "Unable to save question."
      );
    } finally {
      running.current = false;
      setSaving(false);
    }
  }
  const choices = { department: departments, kpiOrPerformanceQue: types };
  return (
    <div className="employee-form-page question-form question-flat-form">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "Edit KPI question" : "Add KPI question"}</h1>
          <p>Enter the question, score and employee groups it applies to.</p>
        </div>
        <Link className="employee-button back-arrow-button" to="/kpi-questions">
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>
      <section className="employee-form-content question-flat-content">
        <header>
          <h2>Question details</h2>
          <p>Choose the department, question type and applicable audience.</p>
        </header>
        {error && (
          <div role="alert" className="employee-error">
            {error}
            {!ready && (
              <button type="button" onClick={() => setRetry((n) => n + 1)}>
                Retry
              </button>
            )}
          </div>
        )}
        {loading ? (
          <p role="status">Loading question form…</p>
        ) : (
          <Renderer
            permissions={[
              edit
                ? permissions.kpiQuestion.update
                : permissions.kpiQuestion.create,
            ]}
          >
            <form onSubmit={submit}>
              <fieldset disabled={saving || !ready}>
                <section className="question-form-section">
                  <h3>Question & marks</h3>
                  <div className="employee-form-fields">
                    {[
                      ["department", "Department"],
                      ["kpiOrPerformanceQue", "Question type"],
                      ["perQueMark", "Marks"],
                    ].map(([key, label]) => {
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
                          { label: String(form[key]), value: form[key] },
                        ];
                      return (
                        <div className="employee-form-field" key={key}>
                          <label htmlFor={"question-" + key}>{label} *</label>
                          {choices[key] ? (
                            <ReactSelect
                              inputId={"question-" + key}
                              className="react-select"
                              classNamePrefix="select"
                              options={options}
                              value={
                                options.find(
                                  (option) => String(option.value) === String(form[key])
                                ) || null
                              }
                              isSearchable
                              isDisabled={saving}
                              onChange={(option) =>
                                setForm((old) =>
                                  key === "kpiOrPerformanceQue"
                                    ? changeType(old, option?.value || "")
                                    : { ...old, [key]: option?.value || "" }
                                )
                              }
                            />
                          ) : (
                            <input
                              placeholder={getInputPlaceholder({
                                label: [label, "*"],
                                id: "question-" + key,
                                type: "number",
                              })}
                              id={"question-" + key}
                              type="number"
                              min="0"
                              step="any"
                              value={form[key]}
                              onChange={(event) =>
                                setForm((old) => ({
                                  ...old,
                                  [key]: event.target.value,
                                }))
                              }
                            />
                          )}
                        </div>
                      );
                    })}
                    <div className="employee-form-field wide">
                      <label htmlFor="question-text">Question *</label>
                      <textarea
                        placeholder={getInputPlaceholder({
                          label: "question",
                          type: "textarea",
                        })}
                        id="question-text"
                        rows={3}
                        value={form.question}
                        onChange={(event) =>
                          setForm((old) => ({ ...old, question: event.target.value }))
                        }
                      />
                    </div>
                  </div>
                </section>
                <section className="question-form-section">
                  <h3>Audience</h3>
                  <p>Choose who this question applies to.</p>
                  <div className="question-audiences">
                    {audiences.map((audience) => (
                        <label key={audience.value}>
                          <input
                            type="checkbox"
                            checked={form[audience.value]}
                            onChange={(event) =>
                              setForm((old) => ({
                                ...old,
                                [audience.value]: event.target.checked,
                              }))
                            }
                          />
                          {audience.label}
                        </label>
                      ))}
                  </div>
                </section>
                <footer className="employee-form-footer">
                  <span />
                  <button
                    type="submit"
                    className="employee-button primary"
                    disabled={saving || !ready}
                  >
                    {saving
                      ? "Saving…"
                      : edit
                        ? "Update question"
                        : "Create question"}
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
