import React from "react";
import { Link } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import NoticeFormFields from "./NoticeFormFields";
import useNoticeForm from "../hooks/useNoticeForm";
import { groups } from "../noticeFormConfig";
import "../../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "../Notice.css";

// Form state hook-এর data দিয়ে আগের add/edit screen render করে।
export default function NoticeFormPage({ id }) {
  const {
    edit,
    original,
    image,
    setImage,
    reading,
    loaded,
    saving,
    error,
    errors,
    setRetry,
    choiceError,
    setChoiceRetry,
    departmentOptions,
    typeOptions,
    change,
    submit,
    form,
  } = useNoticeForm(id);
  return (
    <div className="employee-form-page notice-single-page">
      <header className="employee-page-heading">
        <div>
          <h1>{edit ? "Edit notice" : "Add notice"}</h1>
          <p>Set the notice scope, schedule and content.</p>
        </div>
        <Link className="employee-button back-arrow-button" to="/notice">
          <span className="back-arrow-icon">
            <Icon icon="heroicons:arrow-left" />
          </span>
          Back
        </Link>
      </header>
      <div className="employee-form-layout">
        <section className="employee-form-content">
          {error && (
            <div role="alert" className="employee-error">
              {error}
              {edit && !loaded && (
                <button
                  type="button"
                  onClick={() => setRetry((current) => current + 1)}
                >
                  Retry
                </button>
              )}
            </div>
          )}
          {choiceError && (
            <div role="alert" className="employee-error">
              {choiceError}
              <button
                type="button"
                onClick={() => setChoiceRetry((current) => current + 1)}
              >
                Retry departments
              </button>
            </div>
          )}
          {reading ? (
            <div role="status" className="employee-form-skeleton">
              Loading notice…
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} />
              ))}
            </div>
          ) : (
            <form onSubmit={submit}>
              <fieldset disabled={saving || !loaded}>
                <NoticeFormFields
                  groups={groups}
                  form={form}
                  change={change}
                  errors={errors}
                  departmentOptions={departmentOptions}
                  typeOptions={typeOptions}
                  image={image}
                  setImage={setImage}
                  original={original}
                />
                <footer className="employee-form-footer">
                  <button
                    type="submit"
                    className="employee-button primary"
                    disabled={saving || !loaded}
                  >
                    {saving
                      ? "Saving…"
                      : edit
                        ? "Update notice"
                        : "Create notice"}
                    <Icon icon="heroicons:check" />
                  </button>
                </footer>
              </fieldset>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
