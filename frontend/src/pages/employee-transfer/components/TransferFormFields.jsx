import React from "react";
import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";

// সক্রিয় ধাপের input দেখায় এবং parent form থেকে পাওয়া state update করে।
export default function TransferFormFields({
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
        // Designation ও shift-এর option যথাক্রমে department ও sector অনুযায়ী সীমিত হয়।
        const parent =
          key === "designationId"
            ? form.departmentId
            : key === "shiftId"
              ? form.sectorId
              : "";
        const options = (choices[key] || []).filter(
          (option) => !parent || !option.parent || option.parent === parent
        );
        // পুরোনো record-এর relation নতুন options list-এ না থাকলেও edit-এ দেখায়।
        if (
          fallback[key] &&
          String(form[key]) === String(fallback[key].value) &&
          !options.some((option) => option.value === fallback[key].value)
        ) {
          options.push(fallback[key]);
        }
        const id = `transfer-${key}`;
        const props = {
          id,
          value: form[key],
          required: !!required,
          onChange: (event) => onChange(key, event.target.value),
          "aria-invalid": !!errors[key],
          "aria-describedby": errors[key] ? `error-${key}` : undefined,
        };
        return (
          <div
            key={key}
            className={`employee-form-field ${type === "textarea" ? "wide" : ""}`}
          >
            <label htmlFor={id}>
              {label}
              {required && <span aria-hidden="true"> *</span>}
            </label>
            {type === "select" ? (
              <SearchableNativeSelect {...props}>
                <option value="">Select {label.toLowerCase()}</option>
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
            ) : (
              <input
                placeholder={getInputPlaceholder({
                  label: [
                    label,
                    required && <span aria-hidden="true"> *</span>,
                  ],
                  type,
                })}
                {...props}
                type={type}
              />
            )}
            {errors[key] && (
              <p id={`error-${key}`} className="employee-field-error">
                {Array.isArray(errors[key]) ? errors[key][0] : errors[key]}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
