import React from "react";
import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";

// বর্তমান ধাপের ইনপুট ও শেষ ধাপের review দেখায়; form state parent-এ থাকে যাতে save flow অপরিবর্তিত থাকে।
export default function HolidayFormFields({
  groups,
  form,
  change,
  errors,
  departmentOptions,
  typeOptions,
}) {
  return (
    <>
      <div className="employee-form-fields">
        {groups
          .flatMap((group) => group.fields)
          .map(([key, label, type, required]) => {
            const props = {
              id: `holiday-${key}`,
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
                <label htmlFor={props.id}>
                  {label}
                  {required ? " *" : ""}
                </label>
                {type === "select" ? (
                  <SearchableNativeSelect {...props}>
                    <option value="">
                      {key === "depHoliday"
                        ? "All departments"
                        : "Select holiday type"}
                    </option>
                    {(key === "depHoliday"
                      ? departmentOptions
                      : typeOptions
                    ).map((option) => (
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
                    min={key === "endDate" ? form.startDate : undefined}
                    max={key === "startDate" ? form.endDate : undefined}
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
    </>
  );
}
