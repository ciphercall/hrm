import { useEffect, useRef, useState } from "react";
import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import { Link, useParams } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import { value, dateLabel, attachmentUrl } from "./terminationFields";
import { groups } from "./terminationFormConfig";
import useTerminationForm from "./hooks/useTerminationForm";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./Termination.css";

function AttachmentPreview({ file, url }) {
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  const source = preview || url;
  const isImage =
    file?.type?.startsWith("image/") ||
    /\.(png|jpe?g|gif|webp|bmp|svg)(?:[?#].*)?$/i.test(source);
  if (!source && !file) return null;
  return (
    <div className="termination-attachment-preview">
      {isImage && source ? (
        <a
          href={source}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="View attachment image"
        >
          <img src={source} alt="Attachment preview" />
        </a>
      ) : (
        <span className="termination-attachment-file" title={file?.name}>
          {file?.name || "Existing attachment"}
        </span>
      )}
    </div>
  );
}

export function TerminationFormContent({ id }) {
  // Form data flow hook-এ থাকে; page component step layout render করে।
  const model = useTerminationForm(id);
  const {
    edit,
    navigate,
    form,
    setForm,
    original,
    reading,
    loaded,
    saving,
    error,
    setRetry,
    errors,
    setErrors,
    attachment,
    setAttachment,
    sectors,
    employees,
    choiceError,
    setChoiceRetry,
    employeeOptions,
    sectorOptions,
    typeOptions,
    change,
    submit,
  } = model;
  const attachmentInput = useRef(null);
  return (
    <div className="employee-form-page">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "Edit termination" : "Add termination"}</h1>
          <p>
            Set the employee termination schedule and settlement information.
          </p>
        </div>
        <Link className="employee-button back-arrow-button" to="/termination">
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>
      <div className="employee-form-layout employee-form-flat">
        <section className="employee-form-content">
          <header>
            <h2>Termination details</h2>
            <p>
              Enter the employee, schedule, settlement and document details.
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
                Retry options
              </button>
            </div>
          )}
          {reading ? (
            <div role="status" className="employee-form-skeleton">
              Loading termination…
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} />
              ))}
            </div>
          ) : (
            <form onSubmit={submit}>
              <fieldset disabled={saving || !loaded}>
                <div className="employee-form-fields termination-form-fields">
                  {groups
                    .flatMap((group) => group.fields)
                    .map(([key, label, type, required]) => {
                      const props = {
                        id: `termination-${key}`,
                        value: form[key],
                        required: !!required,
                        onChange: (event) => change(key, event.target.value),
                        "aria-invalid": !!errors[key],
                      };
                      return (
                        <div
                          key={key}
                          className={`employee-form-field ${type === "textarea" ? "wide" : ""} ${key === "others" ? "termination-others-field" : ""} ${key === "note" ? "termination-note-field" : ""}`}
                        >
                          <label htmlFor={props.id}>
                            {label}
                            {required ? " *" : ""}
                          </label>
                          {type === "select" ? (
                            <SearchableNativeSelect {...props}>
                              <option value="">
                                Select {label.toLowerCase()}
                              </option>
                              {(key === "employeeId"
                                ? employeeOptions
                                : key === "sectorId"
                                  ? sectorOptions
                                  : typeOptions
                              ).map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </SearchableNativeSelect>
                          ) : type === "file" ? (
                            <>
                              <div className="employee-file-control">
                                <input
                                  id={props.id}
                                  ref={attachmentInput}
                                  type="file"
                                  onChange={(event) =>
                                    setAttachment(event.target.files?.[0] || null)
                                  }
                                />
                                {attachment && (
                                  <button
                                    type="button"
                                    className="employee-file-clear"
                                    aria-label="Remove selected attachment"
                                    title="Remove selected attachment"
                                    onClick={() => {
                                      setAttachment(null);
                                      if (attachmentInput.current)
                                        attachmentInput.current.value = "";
                                    }}
                                  >
                                    <Icon icon="heroicons:x-mark" />
                                  </button>
                                )}
                              </div>
                              <AttachmentPreview
                                file={attachment}
                                url={attachmentUrl(original || {})}
                              />
                            </>
                          ) : type === "textarea" ? (
                            <textarea
                              placeholder={getInputPlaceholder({
                                label: [label, required ? " *" : ""],
                                type: "textarea",
                              })}
                              {...props}
                              rows={2}
                            />
                          ) : (
                            <input
                              placeholder={getInputPlaceholder({
                                label: [label, required ? " *" : ""],
                                type: type,
                              })}
                              {...props}
                              type={type}
                              min={
                                key === "terminationDate"
                                  ? form.noticeDate
                                  : undefined
                              }
                              max={
                                key === "noticeDate"
                                  ? form.terminationDate
                                  : undefined
                              }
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
                  <dl className="termination-review">
                    {[
                      [
                        "Employee",
                        employeeOptions.find(
                          (option) => option.value === form.employeeId
                        )?.label,
                      ],
                      [
                        "Sector",
                        sectorOptions.find(
                          (option) => option.value === form.sectorId
                        )?.label,
                      ],
                      ["Termination type", form.terminationType],
                      ["Notice date", dateLabel(form.noticeDate)],
                      ["Termination date", dateLabel(form.terminationDate)],
                      ["Provident fund", form.pfStatus],
                      ["Salary", form.salaryStatus],
                      ["Attendance", form.attendanceStatus],
                      ["Meal", form.messStatus],
                      ["Service", form.serviceStatus],
                      ["Others", form.others],
                      ["Note", form.note],
                      [
                        "Attachment",
                        attachment?.name ||
                          (original?.attachment
                            ? "Existing attachment"
                            : "No attachment"),
                      ],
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
                        ? "Update termination"
                        : "Create termination"}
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
export default function TerminationForm() {
  const { id } = useParams();
  return <TerminationFormContent key={id || "create"} id={id} />;
}
