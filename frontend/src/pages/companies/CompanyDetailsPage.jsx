import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import CompanyService from "@/services/CompanyService";
import ImagePreview from "@/components/ui/ImagePreview";
import noImage from "@/assets/images/avatar/no-image.svg";
import Icon from "@/components/ui/Icon";
import usePrintView from "@/hooks/usePrintView";
import { name, detailFields } from "./companyFields";
import "../employees/css/Employees.css";
import "./Company.css";

const groups = [
  { title: "Company identity", keys: ["nameBn", "sloganEn", "sloganBn"] },
  {
    title: "Contact information",
    keys: ["mobile", "phone", "email", "website"],
  },
  { title: "Registration", keys: ["tin", "bin", "status"] },
  { title: "Registered address", keys: ["addressEn", "addressBn", "comEx"] },
];

function CompanySection({ row, title, keys }) {
  const fields = keys
    .map((key) => detailFields.find((field) => field.key === key))
    .filter(Boolean);
  return (
    <section className="employee-detail-section company-info-section">
      <h2>{title}</h2>
      <dl>
        {fields.map((field) => (
          <div key={field.key}>
            <dt>{field.label}</dt>
            <dd
              className={field.key === "status" ? "company-detail-status" : ""}
            >
              {field.value(row)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function CompanyDetailsPage() {
  const { id } = useParams();
  const [row, setRow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: row ? `Company · ${name(row)}` : "Company details",
    printStyles:
      ".company-profile,.company-info-section{break-inside:avoid;border:1px solid #bbb;background:#fff;color:#000;box-shadow:none}.company-profile{margin-bottom:12pt}.company-profile h2,.company-info-section h2{color:#000}.company-profile p,.company-info-section dd{color:#111}.company-info-section dt{color:#555}.company-info-section dl{gap:12pt}.company-profile .company-details-image{background:#fff!important}@page{size:A4 portrait;margin:8mm}",
  });

  useEffect(() => {
    let active = true;
    setRow(null);
    setLoading(true);
    setError("");
    new CompanyService()
      .getOne(id)
      .then((data) => {
        if (!data?.id) throw new Error("Company not found.");
        if (active) setRow(data);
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
  }, [id, retry]);

  return (
    <div className="employee-details-page company-page">
      <header className="employee-page-heading">
        <div>
          <span className="employee-eyebrow">COMPANY DIRECTORY</span>
          <h1>Company details</h1>
          <p>Registered company information and contact details.</p>
        </div>
        <div className="employee-heading-actions">
          <Link className="employee-button back-arrow-button" to="/companies">
            <Icon icon="heroicons:arrow-left" />
            Back
          </Link>
          <Renderer permissions={[permissions.company.print]}>
            <button
              type="button"
              className="employee-button"
              disabled={!row || loading}
              onClick={printView}
            >
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.company.update]}>
            <Link
              className="employee-button primary"
              to={`/company-edit/${id}`}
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
          Loading company details…
          {Array.from({ length: 4 }, (_, index) => (
            <span key={index} />
          ))}
        </div>
      ) : (
        row && (
          <>
            <div ref={printRef} className="employee-print-view">
              <section className="employee-profile company-profile">
                <ImagePreview
                  src={row.image}
                  fallback={noImage}
                  className="company-details-image"
                  label={name(row)}
                />
                <div>
                  <span className="employee-eyebrow">COMPANY #{row.id}</span>
                  <h2>{name(row)}</h2>
                  <p>{row.sloganEn || row.sloganBn || "Company profile"}</p>
                </div>
                <span
                  className={`employee-status company-status-badge is-${String(row.status || "unknown").toLowerCase()}`}
                >
                  {row.status || "Status unavailable"}
                </span>
              </section>
              <div className="employee-detail-grid company-detail-grid">
                {groups.map((group) => (
                  <CompanySection
                    key={group.title}
                    row={row}
                    title={group.title}
                    keys={group.keys}
                  />
                ))}
              </div>
            </div>
          </>
        )
      )}
      {printFrame}
    </div>
  );
}
