import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import EmployeeService from "@/services/EmployeeService";
import Icon from "@/components/ui/Icon";
import "@/components/ui/BackButton.css";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import usePrintView from "@/hooks/usePrintView";
import defaultAvatar from "@/components/ui/defaultAvatar";
import { employeeName, dateLabel, candidateLabel } from "./employeeFields";
import "./css/Employees.css";
function Section({ title, fields, row }) {
  // Section-এর field list ব্যবহার করে label ও formatted value দেখায়।
  return (
    <section className="employee-detail-section">
      <h2>{title}</h2>
      <dl>
        {fields.map(([key, label]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd>
              {["dob", "doj"].includes(key)
                ? dateLabel(row[key])
                : key === "candidate"
                  ? candidateLabel(row)
                  : row[key] || "—"}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
function View({ id }) {
  const [row, setRow] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: row ? `Employee · ${employeeName(row)}` : "Employee details",
    printStyles:
      ".employee-detail-section { break-inside: avoid; border: 1px solid #bbb; background: white; color: black; } .employee-profile { background: white; color: black; } .employee-detail-section dt { color: #555; } .shared-print-letterhead { margin-bottom: 6pt; padding-bottom: 6pt; } .shared-print-signatures { margin-top: 20pt; padding: 0 6pt; } @page { size: A4 portrait; margin: 8mm; }",
  });
  // Route-এর employee id দিয়ে details আনে এবং component unmount হলে পুরোনো response উপেক্ষা করে।
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new EmployeeService()
      .getOne(id)
      .then((data) => {
        if (!data) throw new Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active) setError("Unable to load employee details. Please retry.");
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
          <span className="employee-eyebrow">EMPLOYEE DIRECTORY</span>
          <h1>Employee details</h1>
          <p>Personal information, employment and documents.</p>
        </div>
        <div className="employee-heading-actions">
          <Link className="employee-button back-arrow-button" to="/employees">
            <span className="back-arrow-icon" aria-hidden="true">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </Link>
          <Renderer permissions={[permissions.employee.print]}>
            <button
              className="employee-button"
              onClick={printView}
              disabled={!row || loading}
            >
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.employee.update]}>
            <Link
              className="employee-button primary"
              to={`/update-employee/${id}`}
            >
              <Icon icon="heroicons:pencil-square" />
              Edit
            </Link>
          </Renderer>
        </div>
      </header>
      {loading ? (
        <div className="employee-form-skeleton" role="status">
          Loading employee details…
          {Array.from(
            {
              length: 6,
            },
            (_, i) => (
              <span key={i} />
            )
          )}
        </div>
      ) : error ? (
        <div role="alert" className="employee-error">
          {error}
          <button onClick={() => setRetry((value) => value + 1)}>Retry</button>
        </div>
      ) : (
        row && (
          <div ref={printRef} className="employee-print-view">
            <section className="employee-profile">
              {/* ছবি load না হলে employee gender অনুযায়ী default avatar দেখায়। */}
              <img
                src={row.image || defaultAvatar(row.gender)}
                alt={employeeName(row)}
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = defaultAvatar(row.gender);
                }}
              />
              <div>
                <span className="employee-eyebrow">
                  {row.emp_id || `#${row.id}`}
                </span>
                <h2>{employeeName(row)}</h2>
                <p>
                  {row.email || "—"} · {row.phone_number || "—"}
                </p>
              </div>
              <span className="employee-status">{row.status || "—"}</span>
            </section>
            <div className="employee-detail-grid">
              <Section
                title="Employment & contact"
                row={row}
                fields={[
                  ["emp_id", "Employee ID"],
                  ["doj", "Date of joining"],
                  ["candidate", "Candidate"],
                  ["officeNumber", "Office number"],
                  ["email", "Email"],
                  ["phone_number", "Phone number"],
                ]}
              />
              <Section
                title="Personal information"
                row={row}
                fields={[
                  ["dob", "Date of birth"],
                  ["gender", "Gender"],
                  ["blood_group", "Blood group"],
                  ["marital_status", "Marital status"],
                  ["fathersName", "Father’s name"],
                  ["mothersName", "Mother’s name"],
                  ["family_number", "Family number"],
                ]}
              />
              <Section
                title="Education & documents"
                row={row}
                fields={[
                  ["educationType", "Education type"],
                  ["educationalDetails", "Educational details"],
                  ["nid", "NID number"],
                  ["passport", "Passport number"],
                  ["bank_details", "Bank details"],
                ]}
              />
              <Section
                title="Address information"
                row={row}
                fields={[
                  ["current_address", "Current address"],
                  ["permanent_address", "Permanent address"],
                ]}
              />
            </div>
          </div>
        )
      )}
      {printFrame}
    </div>
  );
}
export default function EmployeeDetails() {
  const { id } = useParams();
  return <View key={id} id={id} />;
}
