import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import { employeeFacilityContent } from "../config/content";

/** সক্রিয় ধাপের input render করে এবং field পরিবর্তন parent form-এ পাঠায়। */
export default function EmployeeFacilityFormFields({
  fields,
  form,
  errors,
  choices,
  fallback,
  onChange,
}) {
  return (
    <div className="employee-form-fields">
      {fields.map(([key, label, type, required]) => {
        let options = choices[key] || [];
        if (key === "designationId") {
          options = options.filter(
            (option) => option.departmentId === String(form.departmentId)
          );
        }
        if (key === "shiftId") {
          options = options.filter(
            (option) => option.sectorId === String(form.sectorId)
          );
        }
        if (
          fallback[key] &&
          form[key] === fallback[key].value &&
          !options.some((option) => option.value === fallback[key].value)
        ) {
          options = [...options, fallback[key]];
        }
        if (
          type === "select" &&
          form[key] &&
          !options.some((option) => String(option.value) === String(form[key]))
        ) {
          options = [...options, { value: form[key], label: form[key] }];
        }

        const props = {
          id: `facility-${key}`,
          value: form[key],
          required: !!required || (key === "serviceBill" && form.quarter),
          onChange: (event) =>
            onChange(
              key,
              type === "checkbox" ? event.target.checked : event.target.value
            ),
          "aria-invalid": Boolean(errors[key]),
        };
        const fieldError = errors[key];

        return (
          <div
            key={key}
            className={`employee-form-field ${type === "textarea" ? "wide" : ""} ${type === "checkbox" ? "facility-checkbox" : ""}`}
          >
            {type === "checkbox" ? (
              <label htmlFor={props.id}>
                <input {...props} type="checkbox" checked={form[key]} />
                <span>{label}</span>
              </label>
            ) : (
              <>
                <label htmlFor={props.id}>
                  {label}
                  {props.required && <span aria-hidden="true"> *</span>}
                </label>
                {type === "select" ? (
                  <SearchableNativeSelect {...props}>
                    <option value="">
                      {employeeFacilityContent.form.select(label)}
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
                      label,
                      type: "textarea",
                    })}
                    {...props}
                    rows={3}
                  />
                ) : (
                  <input
                    placeholder={getInputPlaceholder({ label, type })}
                    {...props}
                    type={type}
                    min={
                      type === "number" &&
                      !["tLeave", "eligibleLeaves"].includes(key)
                        ? 0
                        : undefined
                    }
                    step={type === "number" ? "any" : undefined}
                    disabled={key === "serviceBill" && !form.quarter}
                  />
                )}
              </>
            )}
            {fieldError && (
              <p className="employee-field-error">
                {Array.isArray(fieldError) ? fieldError[0] : fieldError}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
