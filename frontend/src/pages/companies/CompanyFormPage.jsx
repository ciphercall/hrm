import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import SearchableNativeSelect from "@/components/ui/SearchableNativeSelect";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import ImagePreview from "@/components/ui/ImagePreview";
import noImage from "@/assets/images/avatar/no-image.svg";
import CompanyService from "@/services/CompanyService";
import {
  empty,
  fromCompany,
  validate,
  payload,
  statuses,
} from "./companyFields";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./Company.css";

const fieldGroups = [
  {
    title: "Company identity",
    keys: ["nameEn", "nameBn", "sloganEn", "sloganBn", "image"],
  },
  {
    title: "Contact & registration",
    keys: ["mobile", "phone", "email", "website", "tin", "bin", "status"],
  },
  { title: "Addresses & other information", keys: ["addressEn", "addressBn", "comEx"] },
];

const labels = {
  nameEn: "Name (English)",
  nameBn: "Name (Bangla)",
  sloganEn: "Slogan (English)",
  sloganBn: "Slogan (Bangla)",
  mobile: "Mobile",
  phone: "Phone",
  email: "Email",
  website: "Website",
  tin: "TIN",
  bin: "BIN",
  status: "Status",
  addressEn: "Address (English)",
  addressBn: "Address (Bangla)",
  comEx: "Other information",
  image: "Company image",
};

const requiredFields = [
  "nameEn",
  "sloganEn",
  "mobile",
  "phone",
  "email",
  "website",
  "tin",
  "bin",
  "addressEn",
];
const textAreaFields = ["addressEn", "addressBn", "comEx"];

/** Renders the selected field with the same input type and values as the original form. */
function CompanyFormField({
  fieldKey,
  form,
  setForm,
  selectedImageUrl,
  existingImage,
}) {
  const imageInput = useRef(null);
  const label = labels[fieldKey];
  const isRequired = requiredFields.includes(fieldKey);

  if (fieldKey === "image") {
    return (
      <div className="employee-form-field" key={fieldKey}>
        <label htmlFor="company-image">{label}</label>
        <div className="employee-file-control">
          <input
            ref={imageInput}
            id="company-image"
            type="file"
            accept="image/*"
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                image: event.target.files?.[0] || null,
              }))
            }
          />
          {form.image && (
            <button
              type="button"
              className="employee-file-clear"
              aria-label="Remove selected company image"
              title="Remove selected image"
              onClick={() => {
                setForm((current) => ({ ...current, image: null }));
                if (imageInput.current) imageInput.current.value = "";
              }}
            >
              <Icon icon="heroicons:x-mark" />
            </button>
          )}
        </div>
        {(selectedImageUrl || existingImage) && (
          <div className="company-form-image-preview">
            <ImagePreview
              src={selectedImageUrl || existingImage}
              fallback={noImage}
              className="company-details-image"
              label="Company image preview"
            />
            <span>{form.image?.name || "Current company image"}</span>
          </div>
        )}
      </div>
    );
  }

  if (textAreaFields.includes(fieldKey)) {
    return (
      <div className="employee-form-field company-form-wide-field" key={fieldKey}>
        <label htmlFor={`company-${fieldKey}`}>
          {label}
          {isRequired ? " *" : ""}
        </label>
        <textarea
          id={`company-${fieldKey}`}
          rows={3}
          placeholder={`Enter ${label.toLowerCase()}`}
          value={form[fieldKey]}
          onChange={(event) =>
            setForm((current) => ({
              ...current,
              [fieldKey]: event.target.value,
            }))
          }
        />
      </div>
    );
  }

  if (fieldKey === "status") {
    return (
      <div className="employee-form-field" key={fieldKey}>
        <label htmlFor="company-status">{label}</label>
        <SearchableNativeSelect
          id="company-status"
          value={form.status}
          onChange={(event) =>
            setForm((current) => ({ ...current, status: event.target.value }))
          }
        >
          <option value="">Select company status</option>
          {statuses.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </SearchableNativeSelect>
      </div>
    );
  }

  return (
    <div className="employee-form-field" key={fieldKey}>
      <label htmlFor={`company-${fieldKey}`}>
        {label}
        {isRequired ? " *" : ""}
      </label>
      <input
        id={`company-${fieldKey}`}
        type={fieldKey === "email" ? "email" : "text"}
        placeholder={`Enter ${label.toLowerCase()}`}
        required={requiredFields.includes(fieldKey) && fieldKey !== "addressEn"}
        value={form[fieldKey]}
        onChange={(event) =>
          setForm((current) => ({ ...current, [fieldKey]: event.target.value }))
        }
      />
    </div>
  );
}

/** Resolves the route id and remounts the form when switching records. */
export default function CompanyFormPage() {
  const { id } = useParams();
  return <CompanyForm key={id || "new"} id={id} />;
}

/** Owns the company form state, validation, async save, and edit-data loading. */
function CompanyForm({ id }) {
  const edit = Boolean(id);
  const navigate = useNavigate();
  const savingLock = useRef(false);
  const [form, setForm] = useState(empty);
  const [existingImage, setExistingImage] = useState("");
  const [loaded, setLoaded] = useState(!edit);
  const [loading, setLoading] = useState(edit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  // Load saved values only for edit routes and ignore responses after navigation.
  useEffect(() => {
    if (!edit) return undefined;
    let active = true;
    setLoading(true);

    new CompanyService()
      .getOne(id)
      .then((company) => {
        if (!company?.id) throw Error();
        if (active) {
          setForm(fromCompany(company));
          setExistingImage(company.image || "");
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active) setError("Unable to load company details. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, edit, retry]);

  const [selectedImageUrl, setSelectedImageUrl] = useState("");

  // Create a temporary preview URL and release it when the selected file changes.
  useEffect(() => {
    if (!form.image) {
      setSelectedImageUrl("");
      return undefined;
    }

    const imageUrl = URL.createObjectURL(form.image);
    setSelectedImageUrl(imageUrl);
    return () => URL.revokeObjectURL(imageUrl);
  }, [form.image]);

  // Validate the complete flat form, then save the payload exactly once.
  async function submit(event) {
    event.preventDefault();
    if (saving || !loaded) return;
    const validationMessage = validate(form);
    if (validationMessage) {
      setError(validationMessage);
      return;
    }
    if (savingLock.current) return;

    savingLock.current = true;
    setSaving(true);
    setError("");
    try {
      const service = new CompanyService();
      if (edit) await service.update(id, payload(form, true));
      else await service.create(payload(form));
      toast.success(edit ? "Company updated" : "Company added");
      navigate("/companies");
    } catch (cause) {
      const validationErrors = Object.values(
        cause?.response?.data?.errors || {}
      )
        .flat()
        .join(" ");
      setError(
        validationErrors ||
          cause?.response?.data?.message ||
          "Unable to save company. Please retry."
      );
    } finally {
      savingLock.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="employee-form-page company-form">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "EDIT COMPANY" : "ADD COMPANY"}</h1>
          <p>Manage company identity, contacts and registered address.</p>
        </div>
        <Link className="employee-button back-arrow-button" to="/companies">
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>
      <section className="employee-form-content company-flat-content">
        <header>
          <h2>Company details</h2>
          <p>Enter company identity, contact, registration and address information.</p>
        </header>
        {error && (
            <div role="alert" className="employee-error">
              {error}
              {!loaded && (
                <button
                  type="button"
                  onClick={() => setRetry((value) => value + 1)}
                >
                  Retry
                </button>
              )}
            </div>
          )}
        {loading ? (
            <p role="status">Loading company…</p>
          ) : (
            <Renderer
              permissions={[
                edit ? permissions.company.update : permissions.company.create,
              ]}
            >
            <form onSubmit={submit}>
                <fieldset disabled={saving || !loaded}>
                  {fieldGroups.map((group) => (
                    <section className="company-form-section" key={group.title}>
                      <h3>{group.title}</h3>
                      <div className="employee-form-fields">
                        {group.keys.map((fieldKey) => (
                          <CompanyFormField
                            key={fieldKey}
                            fieldKey={fieldKey}
                            form={form}
                            setForm={setForm}
                            selectedImageUrl={selectedImageUrl}
                            existingImage={existingImage}
                          />
                        ))}
                      </div>
                    </section>
                  ))}
                <footer className="employee-form-footer">
                    <span />
                    <button
                      className="employee-button primary"
                      type="submit"
                      disabled={saving || !loaded}
                    >
                      {saving ? "Saving…" : edit ? "Update company" : "Create company"}
                    </button>
                </footer>
                </fieldset>
            </form>
            </Renderer>
        )}
      </section>
    </div>
  );
}
