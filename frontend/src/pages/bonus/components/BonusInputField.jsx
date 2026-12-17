import React from "react";
import ReactSelect from "react-select";
import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";

// React-select বা native input render করে এবং parent-এর change logic invoke করে।
export default function BonusInputField({
  form,
  change,
  loading,
  saving,
  field,
}) {
  const [key, label, type, options] = field,
    list = options || [];
  return (
    <div className="employee-form-field" key={key}>
      <label htmlFor={"bonus-" + key}>{label}</label>
      {type === "select" ? (
        <ReactSelect
          inputId={"bonus-" + key}
          className="react-select"
          classNamePrefix="select"
          options={list}
          value={list.find((option) => option.value === form[key]) || null}
          onChange={(option) => change(key, option?.value || "")}
          isSearchable
          isDisabled={loading || saving}
        />
      ) : (
        <input
          placeholder={getInputPlaceholder({ label, id: "bonus-" + key, type })}
          id={"bonus-" + key}
          type={type}
          value={form[key]}
          min={key === "durationValue" ? 1 : type === "number" ? 0 : undefined}
          step={key === "durationValue" ? 1 : "any"}
          onChange={(event) => change(key, event.target.value)}
        />
      )}
    </div>
  );
}
