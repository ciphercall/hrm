import React from "react";
import ReactSelect from "react-select";

// Assessment scope/date input দেখায়; edit mode-এ saved option-টিও ধরে রাখে।
export default function AssessmentScopeFields({
  choices,
  edit,
  form,
  assessment,
  busy,
  saving,
  ready,
  onChange,
}) {
  return (
    <div className="employee-form-fields">
      {[
        ["sectorId", "Sector"],
        ["departmentId", "Department"],
        ["weeklyOrMonthly", "Frequency"],
        ["audience", "Employee type"],
        ["date", "Date"],
        ["assessmentId", "Assessment"],
      ].map(([key, label]) => {
        let options = choices[key] || [];
        // Edit record-এর saved value option list-এ না থাকলেও নির্বাচিত অবস্থায় দেখায়।
        if (
          edit &&
          form[key] &&
          !options.some((option) => String(option.value) === String(form[key]))
        ) {
          options = [
            ...options,
            {
              value: form[key],
              label:
                key === "assessmentId" ? assessment?.name : String(form[key]),
            },
          ];
        }
        return (
          <div className="employee-form-field" key={key}>
            <label htmlFor={`result-${key}`}>{label} *</label>
            {key === "date" ? (
              <input
                id={`result-${key}`}
                type="date"
                value={form.date}
                onChange={(event) => onChange(key, event.target.value)}
              />
            ) : (
              <ReactSelect
                inputId={`result-${key}`}
                className="react-select"
                classNamePrefix="select"
                options={options}
                value={
                  options.find(
                    (option) => String(option.value) === String(form[key])
                  ) || null
                }
                isSearchable
                isDisabled={edit || busy || saving || !ready}
                onChange={(option) => onChange(key, option?.value ?? "")}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
