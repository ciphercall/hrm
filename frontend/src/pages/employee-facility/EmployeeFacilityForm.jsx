import { Link } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./EmployeeFacility.css";
import EmployeeFacilityAppUserPanel from "./components/EmployeeFacilityAppUserPanel";
import EmployeeFacilityDuplicateStatus from "./components/EmployeeFacilityDuplicateStatus";
import EmployeeFacilityFormAlerts from "./components/EmployeeFacilityFormAlerts";
import EmployeeFacilityFormFields from "./components/EmployeeFacilityFormFields";
import EmployeeFacilitySalarySummary from "./components/EmployeeFacilitySalarySummary";
import UserCredentialsModal from "@/pages/users/components/UserCredentialsModal";
import { employeeFacilityContent } from "./config/content";
import useEmployeeFacilityForm from "./hooks/useEmployeeFacilityForm";

const { form: content } = employeeFacilityContent;

/** Facility form-এর ধাপগুলো ও তাদের ছোট presentation component একত্র করে। */
export default function EmployeeFacilityForm({ id }) {
  const facility = useEmployeeFacilityForm(id);
  const {
    edit,
    form,
    loading,
    loaded,
    saving,
    error,
    errors,
    retryLoad,
    choices,
    fallback,
    optionsError,
    retryChoices,
    duplicate,
    retryDuplicateCheck,
    allocationTotal,
    change,
    calculateBreakdown,
    submit,
    appUser,
    credentials,
    openCredentials,
    closeCredentials,
  } = facility;
  const allFields = content.steps.flatMap((section) => section.fields);
  const duplicatePending =
    !edit &&
    Boolean(form.employeeId) &&
    (duplicate.employeeId !== String(form.employeeId) ||
      duplicate.state !== "clear");

  return (
    <div className="employee-form-page">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? content.editTitle : content.addTitle}</h1>
          <p>{content.description}</p>
        </div>
        <Link
          className="employee-button back-arrow-button"
          to="/employee-facility"
        >
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          {content.back}
        </Link>
      </header>
      <section className="employee-form-content facility-form-flat">
          <header>
            <h2>Employee facility details</h2>
            <p>Set assignment, salary, benefits, leave and payment information.</p>
          </header>
          <EmployeeFacilityFormAlerts
            edit={edit}
            loaded={loaded}
            error={error}
            optionsError={optionsError}
            onRetryLoad={retryLoad}
            onRetryChoices={retryChoices}
          />
          {loading ? (
            <div className="employee-form-skeleton" role="status">
              {content.loading}
              {Array.from({ length: 6 }, (_, index) => (
                <span key={index} />
              ))}
            </div>
          ) : (
            <form onSubmit={submit}>
              <fieldset disabled={saving || !loaded}>
                <EmployeeFacilityDuplicateStatus
                  employeeId={form.employeeId}
                  duplicate={duplicate}
                  onRetry={retryDuplicateCheck}
                />
                <EmployeeFacilitySalarySummary
                  gross={form.sGross}
                  allocationTotal={allocationTotal}
                  onCalculate={calculateBreakdown}
                />
                <EmployeeFacilityFormFields
                  fields={allFields}
                  form={form}
                  errors={errors}
                  choices={choices}
                  fallback={fallback}
                  onChange={change}
                />
                <EmployeeFacilityAppUserPanel
                  form={form}
                  errors={errors}
                  appUser={appUser}
                  onChange={change}
                  onOpenCredentials={openCredentials}
                />
                <footer className="employee-form-footer facility-form-footer">
                  <div>
                    <button type="submit" className="employee-button primary" disabled={saving || duplicatePending}>
                      {saving ? content.saving : edit ? content.update : content.create}
                    </button>
                  </div>
                </footer>
              </fieldset>
            </form>
          )}
      </section>
      <UserCredentialsModal
        open={credentials.open}
        onClose={closeCredentials}
        payload={credentials.payload}
        userId={credentials.userId}
      />
    </div>
  );
}
