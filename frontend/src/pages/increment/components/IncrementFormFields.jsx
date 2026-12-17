import React from "react";
import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import { value } from "../incrementFields";

// Active step-এর fields দেখায়; input ও validation state hook থেকে আসে।
export default function IncrementFormFields({
  groups,
  form,
  options,
  change,
  errors,
  review,
}) {
  return (
    <>
      <div className="employee-form-fields">
        {groups
          .flatMap((group) => group.fields)
          .map(([key, label, type, required, readOnly]) => {
            const props = {
              id: `increment-${key}`,
              value: form[key],
              required: !!required,
              readOnly: !!readOnly,
              onChange: (event) => change(key, event.target.value),
              "aria-invalid": !!errors[key],
            };
            return (
              <div
                key={key}
                className={`employee-form-field ${type === "textarea" ? "wide" : ""}`}
              >
                <label htmlFor={props.id}>
                  {label}
                  {required ? " *" : ""}
                </label>
                {type === "select" ? (
                  <SearchableNativeSelect {...props}>
                    <option value="">Select {label.toLowerCase()}</option>
                    {options(key).map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </SearchableNativeSelect>
                ) : type === "textarea" ? (
                  <textarea
                    placeholder={getInputPlaceholder({
                      label: [label, required ? " *" : ""],
                      type: "textarea",
                    })}
                    {...props}
                    rows={4}
                  />
                ) : (
                  <input
                    placeholder={getInputPlaceholder({
                      label: [label, required ? " *" : ""],
                      type,
                    })}
                    {...props}
                    type={type}
                    min={type === "number" ? 0 : undefined}
                    step={type === "number" ? "0.01" : undefined}
                  />
                )}{" "}
                {errors[key] && (
                  <p className="employee-field-error">
                    {Array.isArray(errors[key]) ? errors[key][0] : errors[key]}
                  </p>
                )}
              </div>
            );
          })}
      </div>
      {review?.length > 0 && (
        <dl className="increment-review">
          {review.map(([label, input]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value(input)}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}
