import Select from "react-select";

// react-select-এ single বা multi employee option নির্বাচন সামলায়।
export default function SupervisorEmployeeSelect({
  id,
  label,
  value,
  items,
  onChange,
  isMulti = false,
  saving,
  loaded,
  loading,
}) {
  return (
    <div className="employee-form-field">
      <label htmlFor={id}>{label} *</label>
      <Select
        inputId={id}
        instanceId={id}
        className="react-select"
        classNamePrefix="select"
        options={items}
        value={
          isMulti
            ? items.filter((option) => value.includes(option.value))
            : items.find((option) => option.value === value) || null
        }
        onChange={(input) =>
          onChange(
            isMulti
              ? (input || []).map((option) => option.value)
              : input?.value || ""
          )
        }
        isMulti={isMulti}
        isSearchable
        isClearable
        isDisabled={
          saving || (id !== "supervisor-sector" && (!loaded || loading))
        }
        isLoading={id !== "supervisor-sector" && loading}
        closeMenuOnSelect={!isMulti}
        placeholder={`Select ${label.toLowerCase()}`}
        noOptionsMessage={() => "No available employees"}
      />
    </div>
  );
}
