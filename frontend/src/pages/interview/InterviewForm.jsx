import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import { Link } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import { candidateName } from "./interviewFields";
import { groups } from "./interviewFormConfig";
import useInterviewForm from "./hooks/useInterviewForm";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./Interview.css";
export default function InterviewForm({ id }) {
  // Interview state/API logic hook-এ থাকে; page শুধু wizard form দেখায়।
  const model = useInterviewForm(id);
  const {
    edit,
    navigate,
    form,
    saving,
    reading,
    loaded,
    error,
    setRetry,
    choices,
    optionsError,
    setOptionsRetry,
    fallback,
    total,
    errors,
    change,
    submit,
  } = model;
  return (
    <div className="employee-form-page">
      <header className="employee-page-heading">
        <div>
          <span className="employee-eyebrow">INTERVIEW MANAGEMENT</span>
          <h1>{edit ? "Edit interview" : "Add interview"}</h1>
          <p>Schedule, assess and record a candidate’s interview.</p>
        </div>
        <Link className="employee-button back-arrow-button" to="/interview">
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>
      <div className="employee-form-layout employee-form-flat">
        <section className="employee-form-content">
          <header>
            <h2>Interview details</h2>
            <p>Schedule, assess and record the candidate’s interview.</p>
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
          {optionsError && (
            <div role="alert" className="employee-error">
              {optionsError}
              <button
                type="button"
                onClick={() => setOptionsRetry((current) => current + 1)}
              >
                Retry choices
              </button>
            </div>
          )}
          {reading ? (
            <div role="status" className="employee-form-skeleton">
              Loading interview information…
              {Array.from(
                {
                  length: 6,
                },
                (_, index) => (
                  <span key={index} />
                )
              )}
            </div>
          ) : (
            <form onSubmit={submit}>
              <fieldset disabled={saving || !loaded}>
                <div className="interview-score-summary">
                  Total assessment score: <strong>{total} / 70</strong>
                </div>
                <div className="employee-form-fields">
                  {groups
                    .flatMap((group) => group.fields)
                    .map(([key, label, type, required]) => {
                      const options = [...(choices[key] || [])];
                      if (
                        fallback[key] &&
                        !options.some(
                          (option) =>
                            String(option.value) === String(fallback[key].value)
                        )
                      )
                        options.push(fallback[key]);
                      if (
                        type === "select" &&
                        form[key] &&
                        !options.some(
                          (option) => String(option.value) === String(form[key])
                        )
                      )
                        options.push({
                          value: form[key],
                          label: form[key],
                        });
                      const props = {
                        id: `interview-${key}`,
                        value: form[key],
                        required: !!required,
                        onChange: (event) => change(key, event.target.value),
                        "aria-invalid": Boolean(errors[key]),
                        "aria-describedby": errors[key]
                          ? `error-${key}`
                          : undefined,
                      };
                      return (
                        <div
                          key={key}
                          className={`employee-form-field ${type === "textarea" ? "wide" : ""}`}
                        >
                          <label htmlFor={props.id}>
                            {label}
                            {required && <span aria-hidden="true"> *</span>}
                          </label>
                          {type === "select" ? (
                            <SearchableNativeSelect {...props}>
                              <option value="">
                                Select {label.toLowerCase()}
                              </option>
                              {options.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </SearchableNativeSelect>
                          ) : type === "textarea" ? (
                            <textarea
                              placeholder={getInputPlaceholder({
                                label: [
                                  label,
                                  required && (
                                    <span aria-hidden="true"> *</span>
                                  ),
                                ],
                                type: "textarea",
                              })}
                              {...props}
                              rows={3}
                            />
                          ) : (
                            <input
                              placeholder={getInputPlaceholder({
                                label: [
                                  label,
                                  required && (
                                    <span aria-hidden="true"> *</span>
                                  ),
                                ],
                                type: type,
                              })}
                              {...props}
                              type={type}
                              min={type === "number" ? 0 : undefined}
                              max={type === "number" ? 10 : undefined}
                              step={type === "number" ? "any" : undefined}
                            />
                          )}
                          {errors[key] && (
                            <p
                              id={`error-${key}`}
                              className="employee-field-error"
                            >
                              {Array.isArray(errors[key])
                                ? errors[key][0]
                                : errors[key]}
                            </p>
                          )}
                        </div>
                      );
                    })}
                </div>
                <footer className="employee-form-footer">
                  <button type="submit" className="employee-button primary">
                    {saving
                      ? "Saving…"
                      : edit
                        ? "Update interview"
                        : "Create interview"}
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
