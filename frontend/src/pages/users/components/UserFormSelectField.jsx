import ReactSelect from "react-select";

// Select ইনপুটকে একই search, clear ও multi-select আচরণে রাখে।
export default function UserFormSelectField({
  label,
  value,
  options,
  onChange,
  placeholder,
  multiple = false,
  required = false,
  disabled = false,
}) {
  return (
    <div className="user-form-field">
      <span>
        {label}
        {required && <b> *</b>}
      </span>
      <ReactSelect
        className="user-form-select"
        classNamePrefix="user-select"
        options={options}
        value={value}
        onChange={onChange}
        placeholder={placeholder || `Select ${label.toLowerCase()}`}
        isMulti={multiple}
        isClearable={!required}
        isSearchable
        isDisabled={disabled}
        closeMenuOnSelect={!multiple}
        noOptionsMessage={() => "No matching options"}
      />
    </div>
  );
}
