import React, { useId } from "react";
import SearchableNativeSelect from "./SearchableNativeSelect";
const Select = ({
  label,
  placeholder = "Select Option",
  classLabel = "form-label",
  className = "",
  classGroup = "",
  register,
  name,
  readonly,
  value,
  error,
  icon,
  disabled,
  required,
  id,
  dataIndex = 0,
  horizontal,
  validate,
  msgTooltip,
  description,
  onChange,
  options,
  defaultValue,

  size,
  ...rest
}) => {
  const generatedId = useId();
  const inputId = id || `select-${generatedId}`;
  const registration = name && register ? register(name) : {};
  options = options || [];
  return (
    <div
      className={`fromGroup mb-4  ${error ? "has-error" : ""}  ${
        horizontal ? "flex" : ""
      }  ${validate ? "is-valid" : ""} `}
    >
      {label && (
        <label
          htmlFor={inputId}
          className={`block capitalize ${classLabel}  ${
            horizontal ? "flex-0 mr-6 md:w-[100px] w-[60px] break-words" : ""
          }`}
        >
          {label}
          {required ? <span className="text-danger-500">*</span> : null}
        </label>
      )}
      <div className={`relative ${horizontal ? "flex-1" : ""}`}>
        <SearchableNativeSelect
          {...registration}
          {...rest}
          onChange={(event) => {
            registration.onChange?.(event);
            if (onChange !== registration.onChange) onChange?.(event);
          }}
          className={`${error ? "has-error" : ""} form-control ${className}`}
          placeholder={placeholder}
          readOnly={readonly}
          disabled={disabled}
          id={inputId}
          name={name}
          dataindex={dataIndex}
          value={value}
          defaultValue={defaultValue}
          required={required}
        >
          <option value="" disabled>
            {placeholder}
          </option>
          {options.map((option, index) => (
            <option
              key={index}
              value={typeof option === "object" ? option.value : option}
              disabled={option?.disabled}
            >
              {typeof option === "object" ? option.label : option}
            </option>
          ))}
        </SearchableNativeSelect>
      </div>
      {/* error and success message*/}
      {error && (
        <div
          className={` mt-2 ${
            msgTooltip
              ? " inline-block bg-danger-500 text-white text-[10px] px-2 py-1 rounded"
              : " text-danger-500 block text-sm"
          }`}
        >
          {error.message}
        </div>
      )}
      {/* validated and success message*/}
      {validate && (
        <div
          className={` mt-2 ${
            msgTooltip
              ? " inline-block bg-success-500 text-white text-[10px] px-2 py-1 rounded"
              : " text-success-500 block text-sm"
          }`}
        >
          {validate}
        </div>
      )}
      {/* only description */}
      {description && <span className="input-description">{description}</span>}
    </div>
  );
};

export default Select;
