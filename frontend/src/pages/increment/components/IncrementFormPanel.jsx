import React from "react";
import IncrementFormFields from "./IncrementFormFields";

// Current step-এর errors, employee loading, inputs ও next/previous actions দেখায়।
export default function IncrementFormPanel({
  edit,
  loaded,
  error,
  setRetry,
  choiceError,
  setChoiceRetry,
  employeeLoading,
  employeeError,
  loadEmployee,
  form,
  reading,
  saving,
  submit,
  groups,
  options,
  change,
  errors,
  review,
}) {
  return (
    <section className="employee-form-content">
      <header>
        <h2>Increment details</h2>
        <p>
          Choose the employee and enter the increment and salary information.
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
            Retry choices
          </button>
        </div>
      )}
      {employeeLoading && (
        <p role="status">Loading current employee information…</p>
      )}
      {employeeError && (
        <div role="alert" className="employee-error">
          {employeeError}
          <button type="button" onClick={() => loadEmployee(form.employeeId)}>
            Retry employee
          </button>
        </div>
      )}
      {reading ? (
        <div role="status" className="employee-form-skeleton">
          Loading increment…
          {Array.from({ length: 5 }, (_, index) => (
            <span key={index} />
          ))}
        </div>
      ) : (
        <form onSubmit={submit}>
          <fieldset disabled={saving || !loaded || employeeLoading}>
            <IncrementFormFields
              groups={groups}
              form={form}
              options={options}
              change={change}
              errors={errors}
              review={review}
            />
            <footer className="employee-form-footer">
              <button type="submit" className="employee-button primary">
                {saving
                  ? "Saving…"
                  : edit
                    ? "Update increment"
                    : "Create increment"}
              </button>
            </footer>
          </fieldset>
        </form>
      )}
    </section>
  );
}
