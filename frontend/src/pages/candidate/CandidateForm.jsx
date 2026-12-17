import { useRef } from "react";
import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import { Link } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import { fileUrl } from "./candidateFields";
import { groups, staticChoices } from "./candidateFormConfig";
import useCandidateForm from "./hooks/useCandidateForm";
import defaultAvatar from "@/components/ui/defaultAvatar";
import ImagePreview from "@/components/ui/ImagePreview";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./Candidate.css";
export default function CandidateForm({ id }) {
  // Data ও submit logic hook-এ রেখে page-এ form layout render করা হয়।
  const model = useCandidateForm(id);
  const fileInputRefs = useRef({});
  const {
    edit,
    navigate,
    form,
    setForm,
    files,
    setFiles,
    existing,
    preview,
    cvPreview,
    saving,
    reading,
    loaded,
    error,
    setRetry,
    choicesError,
    setChoicesRetry,
    circulars,
    fallback,
    errors,
    setErrors,
    submit,
    change,
  } = model;
  return (
    <div className="employee-form-page candidate-form-page employee-form-flat">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "Edit candidate" : "Add candidate"}</h1>
          <p>Personal information, recruitment and candidate documents.</p>
        </div>
        <Link className="employee-button back-arrow-button" to="/candidate">
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>
      <section className="employee-form-content">
          <header>
            <h2>Candidate details</h2>
            <p>Enter personal information, recruitment details and documents.</p>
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
          {choicesError && (
            <div role="alert" className="employee-error">
              {choicesError}
              <button
                type="button"
                onClick={() => setChoicesRetry((current) => current + 1)}
              >
                Retry choices
              </button>
            </div>
          )}
          {reading ? (
            <div role="status" className="employee-form-skeleton">
              Loading candidate information…
              {Array.from({ length: 6 }, (_, i) => (
                <span key={i} />
              ))}
            </div>
          ) : (
            <form onSubmit={submit}>
              <fieldset disabled={saving || !loaded}>
                <div className="employee-form-fields">
                  {groups.flatMap((group) => group.fields).map(([key, label, type, required]) => {
                    const options = [
                      ...(key === "circularId"
                        ? circulars
                        : staticChoices[key] || []),
                    ];
                    if (
                      key === "circularId" &&
                      fallback &&
                      !options.some(
                        (option) => String(option.value) === fallback.value
                      )
                    )
                      options.push(fallback);
                    if (
                      type === "select" &&
                      form[key] &&
                      !options.some(
                        (option) => String(option.value) === String(form[key])
                      )
                    )
                      options.push({ value: form[key], label: form[key] });
                    const props = {
                      id: `candidate-${key}`,
                      value: form[key] ?? "",
                      required: !!required,
                      onChange: (event) => change(key, event.target.value),
                      "aria-invalid": !!errors[key],
                      "aria-describedby": errors[key]
                        ? `error-${key}`
                        : undefined,
                    };
                    return (
                      <div
                        key={key}
                        className={`employee-form-field ${key === "presentAddress" ? "candidate-present-address" : ""} ${key === "permanentAddress" ? "candidate-permanent-address" : ""}`}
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
                                required && <span aria-hidden="true"> *</span>,
                              ],
                              type: "textarea",
                            })}
                            {...props}
                            rows={3}
                          />
                        ) : type === "file" ? (
                          <>
                            <div className="candidate-file-control">
                              <input
                                id={props.id}
                                type="file"
                                accept={key === "image" ? "image/*" : undefined}
                                className={key === "cvFile" ? "candidate-cv-input" : undefined}
                                ref={(element) => {
                                  fileInputRefs.current[key] = element;
                                }}
                                onChange={(event) => {
                                  setFiles((current) => ({
                                    ...current,
                                    [key]: event.target.files[0] || null,
                                  }));
                                  setErrors((current) => ({
                                    ...current,
                                    [key]: undefined,
                                  }));
                                }}
                              />
                              {files[key] && (
                                <button
                                  type="button"
                                  className="candidate-file-remove"
                                  aria-label={`Remove selected ${key === "image" ? "photo" : "CV file"}`}
                                  title="Remove selected file"
                                  onClick={() => {
                                    setFiles((current) => ({ ...current, [key]: null }));
                                    if (fileInputRefs.current[key]) {
                                      fileInputRefs.current[key].value = "";
                                    }
                                  }}
                                >
                                  <Icon icon="heroicons:x-mark" />
                                </button>
                              )}
                            </div>
                            <div
                              className={`candidate-file-preview ${key === "cvFile" ? "candidate-cv-preview" : ""}`}
                            >
                              {key === "image" ? (
                                <ImagePreview
                                  src={preview || fileUrl(existing.image)}
                                  fallback={defaultAvatar(form.gender)}
                                  label="Candidate photo"
                                />
                              ) : null}
                              {key === "cvFile" ? (
                                files.cvFile?.type?.startsWith("image/") ? (
                                  <ImagePreview
                                    src={cvPreview}
                                    fallback={defaultAvatar(form.gender)}
                                    className="candidate-cv-image-thumbnail"
                                    label="CV image preview"
                                  />
                                ) : cvPreview || fileUrl(existing.cvFile) ? (
                                  <a
                                    className="candidate-cv-thumbnail"
                                    href={cvPreview || fileUrl(existing.cvFile)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label="Open candidate CV"
                                    title="Open CV"
                                  >
                                    <Icon icon="heroicons:document-text" />
                                  </a>
                                ) : (
                                  <span className="candidate-cv-thumbnail" aria-hidden="true">
                                    <Icon icon="heroicons:document-text" />
                                  </span>
                                )
                              ) : files[key] ? (
                                <span title={files[key].name}>{files[key].name}</span>
                              ) : (
                                fileUrl(existing[key]) && (
                                  <a
                                    className="candidate-file-link"
                                    href={fileUrl(existing[key])}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    Current {key === "image" ? "photo" : "CV"}
                                  </a>
                                )
                              )}
                            </div>
                          </>
                        ) : (
                          <input
                            placeholder={getInputPlaceholder({
                              label: [
                                label,
                                required && <span aria-hidden="true"> *</span>,
                              ],
                              type: type,
                            })}
                            {...props}
                            type={type}
                            pattern={
                              key === "phoneNumber" ? "01[0-9]{9}" : undefined
                            }
                            maxLength={key === "phoneNumber" ? 11 : undefined}
                            inputMode={type === "tel" ? "numeric" : undefined}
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
                  <div>
                    <button type="submit" className="employee-button primary">
                      {saving ? "Saving…" : edit ? "Update candidate" : "Create candidate"}
                      <Icon icon="heroicons:check" />
                    </button>
                  </div>
                </footer>
              </fieldset>
            </form>
          )}
      </section>
    </div>
  );
}
