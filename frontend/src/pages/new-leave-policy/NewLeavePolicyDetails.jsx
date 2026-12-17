import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import NewLeavePolicyService from "@/services/NewLeavePolicyService";
import usePrintView from "@/hooks/usePrintView";
import {
  value,
  yes,
  leaveType,
  target,
  policyLabel,
  detailFields,
} from "./policyFields";
import { PolicyStatus } from "./PolicyActions";
import "../employees/css/Employees.css";
import "@/components/ui/BackButton.css";

const printStyles =
  "@page { size:A4 portrait; margin:8mm; } .employee-profile,.employee-detail-section { background:white;color:black;border:1px solid #bbb;break-inside:avoid; } .employee-detail-section dt {color:#555}";

/** Displays a named detail section using the shared employee details layout. */
function Section({ title, fields }) {
  return (
    <section className="employee-detail-section">
      <h2>{title}</h2>
      <dl>
        {fields.map(([label, input]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value(input)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Summarizes the policy identity and displays its permission-aware approval control. */
function PolicyProfile({ row, onStatusUpdate }) {
  return (
    <section className="employee-profile">
      <span className="employee-eyebrow">POLICY #{row.id}</span>
      <div>
        <h2>{leaveType(row)}</h2>
        <p>
          {value(row.company?.nameEn || row.company?.name)} ·{" "}
          {value(row.scopeType)}
        </p>
      </div>
      <Renderer
        permissions={[permissions.newLeavePolicy.approved]}
        status={row.status}
      >
        <PolicyStatus details={row} onSuccess={onStatusUpdate} />
      </Renderer>
    </section>
  );
}

/** Groups scope, accrual, comp-off, effective-date, and approval information. */
function PolicyDetailSections({ row }) {
  const accrualKeys = [
    "monthlyDays",
    "yearlyDays",
    "probationMonths",
    "prorataOnJoin",
    "yearlyProrataAfterProbation",
  ];
  const limitKeys = [
    "compoffDaysPerHolidayWork",
    "compoffExpiryDays",
    "monthlyForOfficer",
    "monthlyForWorker",
    "monthlyForSupervisor",
    "effectiveFrom",
    "effectiveTo",
  ];
  const employee = row.employee
    ? [row.employee.emp_id, row.employee.first_name, row.employee.last_name]
        .filter(Boolean)
        .join(" ")
    : "—";

  return (
    <div className="employee-detail-grid">
      <Section
        title="Policy & scope"
        fields={[
          ["Company", row.company?.nameEn || row.company?.name],
          ["Leave type", leaveType(row)],
          ["Scope", row.scopeType],
          ["Target", target(row)],
          ["Sector", row.sector?.name],
          ["Department", row.department?.name],
          ["Designation", row.designation?.name],
          ["Employee", employee],
        ]}
      />
      <Section
        title="Accrual & eligibility"
        fields={[
          ["Accrual method", row.accrualMethod],
          ...detailFields
            .filter((field) => accrualKeys.includes(field.key))
            .map((field) => [field.label, field.value(row)]),
        ]}
      />
      <Section
        title="Compoff, limits & effective dates"
        fields={detailFields
          .filter((field) => limitKeys.includes(field.key))
          .map((field) => [field.label, field.value(row)])}
      />
      <Section
        title="Status & approval"
        fields={[
          ["Status", row.status],
          ["Active", yes(row.active) ? "Yes" : "No"],
          ["Created by", row.crBy],
          ["Approved by", row.appBy],
        ]}
      />
    </div>
  );
}

/** Loads one policy and coordinates retry, print, status, and edit actions. */
function NewLeavePolicyDetailView({ id }) {
  const [row, setRow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const refresh = () => setRetry((current) => current + 1);
  const { printRef, printView, printFrame } = usePrintView({
    title: row ? policyLabel(row) : "Leave policy",
    printStyles,
  });

  // Fetch the requested policy and ignore stale responses on route changes.
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new NewLeavePolicyService()
      .getOne(id)
      .then((data) => {
        if (!data?.id) throw Error("Policy not found");
        if (active) setRow(data);
      })
      .catch((cause) => {
        if (active)
          setError(
            cause?.response?.data?.message || "Unable to load policy details."
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, retry]);

  return (
    <div className="employee-details-page">
      <header className="employee-page-heading">
        <div>
          <h1>LEAVE POLICY DETAILS</h1>
          <p>Policy scope, accrual rules, eligibility and approval.</p>
        </div>
        <div className="employee-heading-actions">
          <Link
            className="employee-button back-arrow-button"
            to="/new-leave-policies"
          >
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </Link>
          <Renderer permissions={[permissions.newLeavePolicy.print]}>
            <button
              className="employee-button"
              onClick={printView}
              disabled={loading || !row || !!error}
            >
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.newLeavePolicy.update]}>
            <Link
              className="employee-button primary"
              to={`/new-lvp-create?id=${id}`}
            >
              <Icon icon="heroicons:pencil-square" />
              Edit
            </Link>
          </Renderer>
        </div>
      </header>
      {loading ? (
        <div role="status" className="employee-form-skeleton">
          Loading policy details…
          {Array.from({ length: 5 }, (_, index) => (
            <span key={index} />
          ))}
        </div>
      ) : error ? (
        <div role="alert" className="employee-error">
          {error}
          <button onClick={refresh}>Retry</button>
        </div>
      ) : row ? (
        <div className="employee-print-view" ref={printRef}>
          <PolicyProfile row={row} onStatusUpdate={refresh} />
          <PolicyDetailSections row={row} />
        </div>
      ) : null}
      {printFrame}
    </div>
  );
}

/** Remounts view state when navigating to another leave policy record. */
export default function NewLeavePolicyDetails() {
  const { id } = useParams();
  return <NewLeavePolicyDetailView key={id} id={id} />;
}
