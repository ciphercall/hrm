import React, { useEffect, useRef, useState } from "react";
import ImagePreview from "@/components/ui/ImagePreview";
import Icon from "@/components/ui/Icon";
import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";

// সব notice field এবং image input একই form-এ দেখায়।
export default function NoticeFormFields({
  groups,
  form,
  change,
  errors,
  departmentOptions,
  typeOptions,
  image,
  setImage,
  original,
}) {
  const [selectedImageUrl, setSelectedImageUrl] = useState("");
  const imageInput = useRef(null);
  useEffect(() => {
    if (!image) {
      setSelectedImageUrl("");
      return;
    }
    const url = URL.createObjectURL(image);
    setSelectedImageUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);
  const previewUrl = image ? selectedImageUrl : original?.image;

  return (
    <>
      <div className="employee-form-fields">
        {groups
          .flatMap((group) => group.fields)
          .map(([key, label, type, required]) => {
            const props = {
              id: `notice-${key}`,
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
                      {key === "departmentId"
                        ? "Select department"
                        : "Select notice type"}
                    </option>
                    {(key === "departmentId"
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
                    min={key === "endDate" ? form.postDate : undefined}
                    max={key === "postDate" ? form.endDate : undefined}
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
      {
        <div className="employee-form-field">
          <label htmlFor="notice-image">Notice image</label>
          <div className="employee-file-control">
            <input
              ref={imageInput}
              id="notice-image"
              type="file"
              accept="image/*"
              onChange={(event) => setImage(event.target.files?.[0] || null)}
            />
            {image && (
              <button
                type="button"
                className="employee-file-clear"
                aria-label="Remove selected notice image"
                title="Remove selected image"
                onClick={() => {
                  setImage(null);
                  if (imageInput.current) imageInput.current.value = "";
                }}
              >
                <Icon icon="heroicons:x-mark" />
              </button>
            )}
          </div>
          <small className="notice-file-name" title={image?.name}>
            {image
              ? image.name
              : original?.image
                ? "Existing image will be kept."
                : "Optional image attachment."}
          </small>
          {previewUrl && (
            <div className="notice-upload-preview">
              <ImagePreview
                src={previewUrl}
                className="notice-upload-thumbnail"
                label="Notice image"
              />
            </div>
          )}
        </div>
      }
    </>
  );
}
