import { useEffect, useRef, useState } from "react";
import Icon from "@/components/ui/Icon";
import ImagePreview from "@/components/ui/ImagePreview";
import noImage from "@/assets/images/avatar/no-image.svg";
import { getInputPlaceholder } from "@/components/ui/inputPlaceholder";
import { documentUrl } from "../leaveFields";
// Reason, note, document ও optional override controls দেখায়।
function LeaveReasonFields({ form, change, original, edit, canOverride }) {
  const [imagePreview, setImagePreview] = useState("");
  const fileInput = useRef(null);
  const selectedImage =
    form.document &&
    (form.document.type?.startsWith("image/") ||
      /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(form.document.name || ""));
  const originalDocument = documentUrl(original || {});
  const existingImage =
    originalDocument &&
    /\.(png|jpe?g|gif|webp|bmp|svg)(?:[?#]|$)/i.test(originalDocument)
      ? originalDocument
      : "";

  useEffect(() => {
    if (!selectedImage) {
      setImagePreview("");
      return undefined;
    }
    const url = URL.createObjectURL(form.document);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [form.document, selectedImage]);

  const clearDocument = () => {
    if (fileInput.current) fileInput.current.value = "";
    change("document", null);
  };

  const textFields = [
    ["reason", "Reason", true],
    ["note", "Note", false],
  ];

  return (
    <>
      {textFields.map(([key, label, required]) => (
        <div className="employee-form-field leave-form-text-field" key={key}>
          <label htmlFor={`leave-${key}`}>
            {label}
            {required ? " *" : ""}
          </label>
          <textarea
            placeholder={getInputPlaceholder({
              label: [label, required ? " *" : ""],
              id: `leave-${key}`,
              type: "textarea",
            })}
            id={`leave-${key}`}
            rows={4}
            required={required}
            value={form[key]}
            onChange={(event) => change(key, event.target.value)}
          />
        </div>
      ))}
      <div className="employee-form-field leave-document-field">
        <label htmlFor="leave-document">Document</label>
        <div className="leave-document-control">
          <div className="leave-document-picker">
            <input
              ref={fileInput}
              id="leave-document"
              type="file"
              onChange={(event) =>
                change("document", event.target.files?.[0] || null)
              }
            />
            {form.document && (
              <button
                type="button"
                className="leave-document-remove"
                aria-label="Remove selected document"
                title="Remove selected document"
                onClick={clearDocument}
              >
                <Icon icon="heroicons:x-mark" />
              </button>
            )}
            {(imagePreview || existingImage || form.document) && (
              <div className="leave-document-preview-panel" aria-live="polite">
                {(imagePreview || (!form.document && existingImage)) && (
                  <div className="leave-document-image-wrap">
                    <ImagePreview
                      src={imagePreview || existingImage}
                      fallback={noImage}
                      className="leave-document-preview-image"
                      label="Leave document image"
                    />
                  </div>
                )}
                {form.document && !selectedImage && (
                  <span title={form.document.name}>
                    <Icon icon="heroicons:document" />
                    <span title={form.document.name}>{form.document.name}</span>
                  </span>
                )}
              </div>
            )}
          </div>
          {!edit && canOverride && (
            <label className="leave-override-field leave-override-field-side">
              <input
                className="leave-override-checkbox"
                type="checkbox"
                checked={form.override}
                onChange={(event) => change("override", event.target.checked)}
              />
              Force create leave
            </label>
          )}
        </div>
        {original?.document && (
          <small>
            Existing document is retained unless a new file is selected.
          </small>
        )}
      </div>
    </>
  );
}

export default LeaveReasonFields;
