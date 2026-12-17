import { useRef } from "react";
import Icon from "@/components/ui/Icon";
import ImagePreview from "@/components/ui/ImagePreview";
import defaultAvatar from "@/components/ui/defaultAvatar";
import { employeeContent } from "../config/content";

/** Employee photo নির্বাচন, preview এবং validation message দেখায়। */
export default function EmployeePhotoUpload({
  preview,
  existingImage,
  selectedImage,
  gender,
  error,
  onChange,
}) {
  const { form } = employeeContent;
  const inputRef = useRef(null);

  return (
    <div className="employee-form-field employee-photo-upload employee-photo-upload-inline">
      <label htmlFor="employee-image">{form.photograph}</label>
      {/* File input থেকে প্রথম ছবি parent form state-এ পাঠায়। */}
      <div className="employee-file-control">
        <input
          ref={inputRef}
          id="employee-image"
          type="file"
          accept="image/*"
          onChange={(event) => onChange(event.target.files?.[0] || null)}
        />
        {selectedImage && (
          <button
            type="button"
            className="employee-file-clear"
            aria-label="Remove selected employee photo"
            title="Remove selected photo"
            onClick={() => {
              onChange(null);
              if (inputRef.current) inputRef.current.value = "";
            }}
          >
            <Icon icon="heroicons:x-mark" />
          </button>
        )}
      </div>
      <div className="employee-photo-preview">
        <ImagePreview
          src={preview || existingImage}
          fallback={defaultAvatar(gender)}
          className="employee-photo-thumbnail"
          label={form.photograph}
        />
      </div>
      {error && <p className="employee-field-error">{error[0]}</p>}
    </div>
  );
}
