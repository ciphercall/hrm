import React from "react";
import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";

// Current step-এর input render করে এবং API validation message যুক্ত করে।
export default function ProvidentFundFormFields({
  fields,
  form,
  errors,
  employees,
  change,
}) {
  return (
    <div className="employee-form-fields">
      {fields.map(([key, label, type, required]) => {
        const id = `providentFund-${key}`;
        const common = {
          id,
          value: form[key],
          required: !!required,
          onChange: (event) => change(key, event.target.value),
          "aria-invalid": !!errors[key],
        };
        return (
          <div
            key={key}
            className={`employee-form-field ${type === "textarea" ? "wide" : ""}`}
          >
            <label htmlFor={id}>
              {label}
              {required ? " *" : ""}
            </label>
            {type === "select" ? (
              <SearchableNativeSelect {...common}>
                <option value="">Select employee</option>
                {employees.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </SearchableNativeSelect>
            ) : type === "textarea" ? (
              <textarea
                placeholder={getInputPlaceholder({
                  label: [label, required ? " *" : ""],
                  type,
                })}
                {...common}
                rows={4}
              />
            ) : (
              <input
                placeholder={getInputPlaceholder({
                  label: [label, required ? " *" : ""],
                  type,
                })}
                {...common}
                type={type}
                min={type === "number" ? 0 : undefined}
                max={key === "percentPf" ? 100 : undefined}
                step={type === "number" ? "0.01" : undefined}
              />
            )}
            {errors[key] && (
              <p className="employee-field-error">
                {Array.isArray(errors[key]) ? errors[key][0] : errors[key]}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
