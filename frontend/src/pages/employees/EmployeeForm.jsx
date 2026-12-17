import { Link } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import "@/components/ui/FormSurface.css";
import "./css/Employees.css";
import EmployeeCandidatePicker from "./components/EmployeeCandidatePicker";
import EmployeeFormFields from "./components/EmployeeFormFields";
import EmployeeFormFooter from "./components/EmployeeFormFooter";
import { employeeContent } from "./config/content";
import useEmployeeForm from "./hooks/useEmployeeForm";

const { form: formContent } = employeeContent;

/** Add/edit employee form-এর state ও ছোট presentation component-গুলো একত্র করে। */
export default function EmployeeForm({ id }) {
  const employeeForm = useEmployeeForm(id);
  const {
    edit,
    form,
    candidates,
    candidate,
    existingImage,
    preview,
    image,
    reading,
    saving,
    error,
    errors,
    candidateLoading,
    optionsError,
    loaded,
    changeField,
    selectCandidate,
    submit,
    retryLoad,
    setImage,
  } = employeeForm;
  const allFields = formContent.steps.flatMap((section) => section.fields);

  return (
    <div className="employee-form-page">
      <header className="employee-page-heading">
        <div>
          <span className="employee-eyebrow">{formContent.directory}</span>
          <h1>{edit ? formContent.editTitle : formContent.addTitle}</h1>
          <p>
            {edit ? formContent.editDescription : formContent.addDescription}
          </p>
        </div>
        <Link className="employee-button" to="/employees">
          <Icon icon="heroicons:arrow-left" />
          {formContent.back}
        </Link>
      </header>
      <section className="employee-form-content employee-form-flat">
          <header>
            <h2>Employee details</h2>
            <p>Enter personal information, employment details and documents.</p>
          </header>
          {error && (
            <div role="alert" className="employee-error">
              {error}
              {edit && !loaded && (
                <button type="button" onClick={retryLoad}>
                  {formContent.retry}
                </button>
              )}
            </div>
          )}
          {reading ? (
            <div role="status" className="employee-form-skeleton">
              {formContent.loading}
              {Array.from({ length: 6 }, (_, index) => (
                <span key={index} />
              ))}
            </div>
          ) : (
            <form onSubmit={submit}>
              <fieldset
                disabled={saving || candidateLoading || (edit && !loaded)}
              >
                <EmployeeCandidatePicker
                  candidates={candidates}
                  candidate={candidate}
                  edit={edit}
                  optionsError={optionsError}
                  candidateLoading={candidateLoading}
                  onSelect={selectCandidate}
                  onRetry={retryLoad}
                />
                <EmployeeFormFields
                  fields={allFields}
                  form={form}
                  errors={errors}
                  choices={formContent.choices}
                  onChange={changeField}
                  photo={{
                    preview,
                    existingImage,
                    selectedImage: image,
                    gender: form.gender,
                    error: errors.image,
                    onChange: setImage,
                  }}
                />
                <EmployeeFormFooter edit={edit} saving={saving} />
              </fieldset>
            </form>
          )}
      </section>
    </div>
  );
}
