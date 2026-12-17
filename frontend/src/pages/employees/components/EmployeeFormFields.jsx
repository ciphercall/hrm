import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import EmployeePhotoUpload from "./EmployeePhotoUpload";

/** সক্রিয় ধাপের input-গুলো দেখায় এবং পরিবর্তন parent form state-এ পাঠায়। */
export default function EmployeeFormFields({
  fields,
  form,
  errors,
  choices,
  onChange,
  photo,
}) {
  return (
    <div className="employee-form-fields">
      {fields.map(([key, label, type = "text", required]) => (
        <div
          key={key}
          className={`employee-form-field ${
            key === "educationalDetails"
              ? "employee-education-details"
              : key === "current_address"
              ? "employee-current-address"
              : key === "permanent_address"
                ? "employee-permanent-address"
                : type === "textarea"
                  ? "wide"
                  : ""
          }`}
        >
          <label htmlFor={`employee-${key}`}>
            {label}
            {required && <span aria-hidden="true"> *</span>}
          </label>
          {/* Choice-এ duplicate বাদ দেয়, তবে edit record-এর পুরোনো value-ও option-এ রাখে। */}
          {type === "select" ? (
            <SearchableNativeSelect
              id={`employee-${key}`}
              value={form[key]}
              onChange={(event) => onChange(key, event.target.value)}
            >
              <option value="">Select {label.toLowerCase()}</option>
              {[
                ...new Set([
                  ...choices[key],
                  ...(form[key] ? [form[key]] : []),
                ]),
              ].map((value) => (
                <option key={value}>{value}</option>
              ))}
            </SearchableNativeSelect>
          ) : type === "textarea" ? (
            <textarea
              placeholder={getInputPlaceholder({
                label: [label, required && <span aria-hidden="true"> *</span>],
                id: `employee-${key}`,
                type: "textarea",
              })}
              id={`employee-${key}`}
              rows={3}
              value={form[key]}
              required={required}
              onChange={(event) => onChange(key, event.target.value)}
            />
          ) : (
            <input
              placeholder={getInputPlaceholder({
                label: [label, required && <span aria-hidden="true"> *</span>],
                id: `employee-${key}`,
                type,
              })}
              id={`employee-${key}`}
              type={type}
              value={form[key]}
              required={required}
              onChange={(event) => onChange(key, event.target.value)}
              aria-invalid={Boolean(errors[key])}
            />
          )}{" "}
          {errors[key] && (
            <p className="employee-field-error">{errors[key][0]}</p>
          )}
        </div>
      ))}
      {photo && <EmployeePhotoUpload {...photo} />}
    </div>
  );
}
