import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import DepartmentService from "@/services/DepartmentService";
import Icon from "@/components/ui/Icon";
import usePrintView from "@/hooks/usePrintView";
import "./Department.css";

const show = (value) => (value == null || value === "" ? "—" : String(value));

function DepartmentSection({ title, fields, row }) {
  return (
    <section className="employee-detail-section department-info-section">
      <h2>{title}</h2>
      <dl>
        {fields.map(([label, key]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd className={key === "status" ? "department-detail-status" : ""}>
              {show(row[key])}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function DepartmentDetailsPage() {
  const { id } = useParams();
  const [row, setRow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: row ? `Department · ${row.name || id}` : "Department details",
    printStyles:
      ".department-profile,.department-info-section{break-inside:avoid;border:1px solid #bbb;background:#fff;color:#000;box-shadow:none}.department-profile{margin-bottom:12pt}.department-profile h2,.department-info-section h2{color:#000}.department-profile p,.department-info-section dd{color:#111}.department-info-section dt{color:#555}.department-info-section dl{gap:12pt}@page{size:A4 portrait;margin:8mm}",
  });

  useEffect(() => {
    let active = true;
    setRow(null);
    setLoading(true);
    setError("");
    new DepartmentService()
      .getOne(id)
      .then((data) => {
        if (!data?.id) throw new Error("Department not found.");
        if (active) setRow(data);
      })
      .catch(() => {
        if (active)
          setError("Unable to load department details. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, retry]);

  return (
    <div className="employee-details-page department-page department-detail-page">
      <header className="employee-page-heading">
        <div>
          <span className="employee-eyebrow">DEPARTMENT DIRECTORY</span>
          <h1>Department details</h1>
          <p>Department location, description and status.</p>
        </div>
        <div className="employee-heading-actions">
          <Link className="employee-button back-arrow-button" to="/departments">
            <Icon icon="heroicons:arrow-left" />
            Back
          </Link>
          <Renderer permissions={[permissions.department.print]}>
            <button
              type="button"
              className="employee-button"
              onClick={printView}
              disabled={!row || loading}
            >
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.department.update]}>
            <Link
              className="employee-button primary"
              to={`/department-edit/${id}`}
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
          <button type="button" onClick={() => setRetry((value) => value + 1)}>
            Retry
          </button>
        </div>
      ) : loading ? (
        <div role="status" className="employee-form-skeleton">
          Loading department details…
          {Array.from({ length: 3 }, (_, index) => (
            <span key={index} />
          ))}
        </div>
      ) : (
        row && (
          <div ref={printRef} className="employee-print-view">
            <section className="employee-profile department-profile">
              <div className="department-profile-mark">
                <Icon icon="heroicons:building-office-2" />
              </div>
              <div>
                <span className="employee-eyebrow">DEPARTMENT #{row.id}</span>
                <h2>{row.name || `Department ${id}`}</h2>
                <p>{row.depLocation || "Department profile"}</p>
              </div>
              <span
                className={`employee-status department-status-badge is-${String(row.status || "unknown").toLowerCase()}`}
              >
                {row.status || "Status unavailable"}
              </span>
            </section>
            <div className="employee-detail-grid department-detail-grid">
              <DepartmentSection
                title="Department information"
                row={row}
                fields={[
                  ["Location", "depLocation"],
                  ["Status", "status"],
                ]}
              />
              <DepartmentSection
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
