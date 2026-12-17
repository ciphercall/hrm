import React, { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import TableActionMenu from "@/components/ui/TableActionMenu";
import GlobalStatusUpdate from "@/components/ui/GlobalStatusUpdate";
import GlobalDeleteConfirmation from "@/components/ui/GlobalDeleteConfirmation";
import Icon from "@/components/ui/Icon";
import FormStepConnector from "@/components/ui/FormStepConnector";
import { text, workerStatuses, approvalStatuses } from "./contractFields";
import "../employees/css/Employees.css";
import "@/components/ui/FormSurface.css";
import "@/components/ui/BackButton.css";
import "./Contractual.css";
const Viewer = lazy(() => import("@/components/ui/TablePdfViewer"));
export function Pdf(props) {
  return (
    <div className="contract-print">
      <Suspense fallback={<p role="status">Preparing print viewer…</p>}>
        <Viewer {...props} />
      </Suspense>
    </div>
  );
}
export function Status({ kind, service, ...props }) {
  return (
    <GlobalStatusUpdate
      {...props}
      options={kind === "contractualWorker" ? workerStatuses : approvalStatuses}
      title="Update status"
      recordLabel={(row) => row.name || `Record #${row.id}`}
      onUpdate={(id, status) => new service().updateStatus(id, status)}
    />
  );
}
export function StatusCell({ kind, service, details, onSuccess }) {
  const { user } = useSelector((state) => state.auth),
    auth = new AuthorizationService(user || null);
  return auth.canRender(
    [permissions[kind].approved],
    user?.permissions || []
  ) ? (
    <Status
      kind={kind}
      service={service}
      details={details}
      onSuccess={onSuccess}
    />
  ) : (
    <span
      className="global-status-trigger contract-status"
      data-status={String(details.status || "").toLowerCase()}
    >
      {text(details.status)}
    </span>
  );
}
export function Actions({ row, kind, service, view, edit, onSuccess }) {
  const { user } = useSelector((state) => state.auth),
    auth = new AuthorizationService(user || null),
    can = (key) =>
      auth.canRender([permissions[kind][key]], user?.permissions || []),
    [status, setStatus] = useState(false),
    [remove, setRemove] = useState(false);
  const items = [
    view && { key: "read", label: "View", icon: "heroicons:eye", to: view },
    edit && {
      key: "update",
      label: "Edit",
      icon: "heroicons:pencil-square",
      to: edit,
    },
    {
      key: "approved",
      label: "Status",
      icon: "heroicons:adjustments-horizontal",
      onClick: () => setStatus(true),
    },
    {
      key: "delete",
      label: "Delete",
      icon: "heroicons:trash",
      danger: true,
      onClick: () => setRemove(true),
    },
  ].filter((item) => item && can(item.key));
  return (
    <>
      <TableActionMenu
        label={`Actions for ${row.name || "#" + row.id}`}
        items={items}
      />
      {can("approved") && (
        <Status
          kind={kind}
          service={service}
          details={row}
          open={status}
          setOpen={setStatus}
          hideTrigger
          onSuccess={onSuccess}
        />
      )}
      {can("delete") && (
        <GlobalDeleteConfirmation
          open={remove}
          setOpen={setRemove}
          hideTrigger
          id={row.id}
          name={row.name || `Record #${row.id}`}
          onDelete={(id) => new service().delete(id)}
          onSuccess={onSuccess}
        />
      )}
    </>
  );
}
export function Section({ title, fields }) {
  return (
    <section className="employee-detail-section">
      <h2>{title}</h2>
      <dl>
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{text(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
export function Back({ to }) {
  return (
    <Link className="employee-button back-arrow-button" to={to}>
      <span className="back-arrow-icon">
        <Icon icon="heroicons:arrow-left" />
      </span>
      Back
    </Link>
  );
}
export function Expanded({ data, fields }) {
  return (
    <div className="contract-expanded">
      {fields.map((field) => (
        <div key={field.key}>
          <strong>{field.label}</strong>
          <p>{field.value(data)}</p>
        </div>
      ))}
    </div>
  );
}
export function Wizard({ title, back, steps, step, children }) {
  return (
    <div className="employee-form-page contractual-page">
      <header className="employee-page-heading">
        <div>
          <h1>{title}</h1>
          <p>Complete each step, then review before saving.</p>
        </div>
        <Back to={back} />
      </header>
      <div className="employee-form-layout">
        <FormStepConnector
          activeStep={step}
          stepSelector=".employee-step"
          panelSelector=".employee-form-content"
        />
        <aside>
          <p className="employee-eyebrow">SETUP</p>
          {steps.map((label, index) => (
            <div
              key={label}
              className={`employee-step ${step === index ? "active" : ""}`}
            >
              <span>{index < step ? "✓" : index + 1}</span>
              <div>
                <strong>{label}</strong>
                <small>
                  {index < step
                    ? "Completed"
                    : index === step
                      ? "Current step"
                      : "Up next"}
                </small>
              </div>
            </div>
          ))}
        </aside>
        <section className="employee-form-content">
          <header>
            <span className="employee-eyebrow">
              STEP {step + 1} OF {steps.length}
            </span>
            <h2>{steps[step]}</h2>
          </header>
          {children}
        </section>
      </div>
    </div>
  );
}
export function Footer({ step, setStep, busy, lastLabel = "Save", onNext }) {
  return (
    <footer className="employee-form-footer">
      <span>{step + 1} / 3</span>
      <div>
        {step > 0 && (
          <button
            type="button"
            disabled={busy}
            className="employee-button"
            onClick={() => setStep(step - 1)}
          >
            Previous
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          className="employee-button primary"
          onClick={onNext}
        >
          {busy ? "Please wait…" : step === 2 ? lastLabel : "Continue"}
        </button>
      </div>
    </footer>
  );
}
