import GlobalFilters from "@/components/ui/GlobalFilters";
import FormStepConnector from "@/components/ui/FormStepConnector";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";

// Payroll group edit-এর তিনটি review step ও তাদের controls দেখায়।
const PayrollGroupEditWizard = ({
  groups,
  step,
  setStep,
  filter,
  setFilter,
  setQuery,
  refresh,
  loading,
  saving,
  print,
  pdf,
  table,
  sections,
  submit,
  canEdit,
  rows,
  dirty,
}) => (
  <div className="employee-form-layout payroll-group-layout">
    <FormStepConnector
      activeStep={step}
      stepSelector=".employee-step"
      panelSelector=".employee-form-content"
    />
    <aside>
      <p className="employee-eyebrow">PAYROLL UPDATE</p>
      {groups.map((group, index) => (
        <div
          key={group.title}
          className={`employee-step ${step === index ? "active" : ""}`}
        >
          <span>{index < step ? "✓" : index + 1}</span>
          <div>
            <strong>{group.title}</strong>
            <small>
              {index < step
                ? "Completed"
                : index === step
                  ? "Current step"
                  : "Up next"}
            </small>
          </div>
        </div>
      ))}
    </aside>
    <section
      className={`employee-form-content payroll-generation-panel ${step === 1 ? "payroll-group-edit-panel" : ""}`}
    >
      <header>
        <span className="employee-eyebrow">STEP {step + 1} OF 3</span>
        <h2>{groups[step].title}</h2>
        <p>{groups[step].description}</p>
      </header>
      {step === 1 && (
        <GlobalFilters
          title="Find employees to edit"
          fields={[
            {
              key: "employee",
              label: "Employee name or ID",
              value: filter,
              onChange: setFilter,
            },
          ]}
          loading={loading || saving}
          onSearch={() => setQuery(filter)}
          onReset={() => {
            setFilter("");
            setQuery("");
          }}
          onRefresh={refresh}
        />
      )}{" "}
      {print ? pdf : step === 1 && table}
      <form onSubmit={submit}>
        <fieldset disabled={loading || saving || !canEdit}>
          {step !== 1 && (
            <dl className="payroll-review">
              {sections
                .flatMap((section) => section.fields)
                .map((field) => (
                  <div key={field.label}>
                    <dt>{field.label}</dt>
                    <dd>{field.value}</dd>
                  </div>
                ))}
            </dl>
          )}
          <footer className="employee-form-footer">
            <span>{step + 1} / 3</span>
            <div>
              {step > 0 && (
                <button
                  type="button"
                  className="employee-button"
                  onClick={() => setStep(step - 1)}
                >
                  Previous
                </button>
              )}
              <Renderer permissions={[permissions.payroll.update]}>
                <button
                  type="submit"
                  className="employee-button primary"
                  disabled={!rows.length || (step === 2 && !dirty)}
                >
                  {saving
                    ? "Updating…"
                    : step < 2
                      ? "Continue"
                      : "Update payrolls"}
                </button>
              </Renderer>
            </div>
          </footer>
        </fieldset>
      </form>
    </section>
  </div>
);

export default PayrollGroupEditWizard;
