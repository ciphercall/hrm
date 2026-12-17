import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import DesignationService from "@/services/DesignationService";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import usePrintView from "@/hooks/usePrintView";
import "./Designation.css";

const show = (value) => (value == null || value === "" ? "—" : String(value));
function Section({ title, fields, row }) {
  return (
    <section className="employee-detail-section designation-info-section">
      <h2>{title}</h2>
      <dl>
        {fields.map(([label, key, value]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd>{show(value ? value(row) : row[key])}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
export default function DesignationDetailsPage() {
  const { id } = useParams(),
    [row, setRow] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: row ? `Designation · ${row.name || id}` : "Designation details",
    printStyles:
      ".designation-profile,.designation-info-section{break-inside:avoid;border:1px solid #bbb;background:#fff;color:#000;box-shadow:none}.designation-profile{margin-bottom:12pt}.designation-profile h2,.designation-info-section h2{color:#000}.designation-profile p,.designation-info-section dd{color:#111}.designation-info-section dt{color:#555}@page{size:A4 portrait;margin:8mm}",
  });
  useEffect(() => {
    let active = true;
    setRow(null);
    setLoading(true);
    setError("");
    new DesignationService()
      .getOne(id)
      .then((data) => {
        if (!data?.id) throw new Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active)
          setError("Unable to load designation details. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, retry]);
  return (
    <div className="employee-details-page designation-page">
      <header className="employee-page-heading">
        <div>
          <span className="employee-eyebrow">DESIGNATION DIRECTORY</span>
          <h1>Designation details</h1>
          <p>Designation department, leave entitlement and facility type.</p>
        </div>
        <div className="employee-heading-actions">
          <Link
            className="employee-button back-arrow-button"
            to="/designations"
          >
            <Icon icon="heroicons:arrow-left" />
            Back
          </Link>
          <Renderer permissions={[permissions.designation.print]}>
            <button
              className="employee-button"
              type="button"
              onClick={printView}
              disabled={!row || loading}
            >
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.designation.update]}>
            <Link
              className="employee-button primary"
              to={`/designation-edit/${id}`}
            >
              <Icon icon="heroicons:pencil-square" />
              Edit
            </Link>
          </Renderer>
        </div>
      </header>
      {error ? (
        <div role="alert" className="employee-error">
          {error}
          <button type="button" onClick={() => setRetry((n) => n + 1)}>
            Retry
          </button>
        </div>
      ) : loading ? (
        <div role="status" className="employee-form-skeleton">
          Loading designation…
          {Array.from({ length: 3 }, (_, i) => (
            <span key={i} />
          ))}
        </div>
      ) : (
        row && (
          <div ref={printRef} className="employee-print-view">
            <section className="employee-profile designation-profile">
              <div className="designation-profile-mark">
                <Icon icon="heroicons:briefcase" />
              </div>
              <div>
                <span className="employee-eyebrow">DESIGNATION #{row.id}</span>
                <h2>{row.name || `Designation ${id}`}</h2>
                <p>{row.department?.name || "Department not assigned"}</p>
              </div>
              <span
                className={`employee-status designation-status-badge is-${String(row.status || "unknown").toLowerCase()}`}
              >
                {row.status || "Status unavailable"}
              </span>
            </section>
            <div className="employee-detail-grid designation-detail-grid">
              <Section
                title="Designation information"
                row={row}
                fields={[
                  ["Department", "departmentName", (r) => r.department?.name],
                  ["Facility type", "facilityType"],
                  ["Status", "status"],
                ]}
              />
              <Section
                title="Leave entitlement"
                row={row}
                fields={[["Leave count days", "leaveCount"]]}
              />
              <Section
                title="Description"
                row={row}
                fields={[["Description", "description"]]}
              />
            </div>
          </div>
        )
      )}
      {printFrame}
    </div>
  );
}
