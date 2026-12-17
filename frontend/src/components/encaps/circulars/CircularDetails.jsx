import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import dayjs from "dayjs";
import Icon from "@/components/ui/Icon";
import "@/components/ui/BackButton.css";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import CircularService from "@/services/CircularService";
import usePrintView from "@/hooks/usePrintView";
import "./CircularDetails.css";

const formatDate = (value) =>
  value && dayjs(value).isValid() ? dayjs(value).format("DD MMM YYYY") : "—";
const display = (value) =>
  value === null || value === undefined || value === "" ? "—" : value;

function DetailSection({ title, icon, items }) {
  return (
    <section className="circular-detail-section">
      <header>
        <Icon icon={icon} />
        <h2>{title}</h2>
      </header>
      <dl>
        {items.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{display(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function DetailsContent({ id }) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: `Circular Details - ${details?.cName || id}`,
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new CircularService()
      .getOne(id)
      .then((data) => {
        if (!data) throw new Error("Circular not found");
        if (active) setDetails(data);
      })
      .catch(() => {
        if (active) setError("Unable to load this circular. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, retry]);

  const employee = details?.employee;
  const employeeName = employee
    ? [employee.first_name, employee.last_name].filter(Boolean).join(" ")
    : "";
  const assignedBy = employeeName
    ? `${employeeName}${employee.emp_id ? ` (${employee.emp_id})` : ""}`
    : "—";
  const status = String(details?.status || "Unknown");

  return (
    <>
      <div ref={printRef} className="circular-detail-page" aria-busy={loading}>
        <header className="circular-detail-heading">
          <div>
            <span className="circular-detail-eyebrow">RECRUITMENT</span>
            <h1>Circular Details</h1>
            <p>
              Campaign overview, candidate requirements and team information.
            </p>
          </div>
          <div className="circular-detail-actions" data-print-hidden>
            <Link
              to="/circulars"
              className="circular-detail-back back-arrow-button"
            >
              <span className="back-arrow-icon" aria-hidden="true">
                <Icon icon="heroicons:arrow-left" />
              </span>
              Back
            </Link>
            {!loading && !error && details && (
              <Renderer permissions={[permissions.circular.print]}>
                <button
                  type="button"
                  className="circular-detail-print"
                  onClick={printView}
                >
                  <Icon icon="heroicons:printer" />
                  Print
                </button>
              </Renderer>
            )}
            {!loading && !error && details && (
              <Renderer permissions={[permissions.circular.update]}>
                <Link
                  to={`/update-circular/${id}`}
                  className="circular-detail-edit"
                >
                  <Icon icon="heroicons:pencil-square" />
                  Edit
                </Link>
              </Renderer>
            )}
          </div>
        </header>
        {loading ? (
          <div
            className="circular-detail-loading"
            role="status"
            aria-label="Loading circular details"
          >
            <div
              className="circular-detail-skeleton circular-detail-skeleton-wide"
              aria-hidden="true"
            />
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="circular-detail-skeleton"
                aria-hidden="true"
              />
            ))}
            <span className="sr-only">Loading circular details…</span>
          </div>
        ) : error ? (
          <div className="circular-detail-error" role="alert">
            <Icon icon="heroicons:exclamation-circle" />
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setRetry((value) => value + 1)}
            >
              Try again
            </button>
          </div>
        ) : (
          details && (
            <>
              <section className="circular-detail-overview">
                <div className="circular-detail-identity">
                  <span className="circular-detail-symbol">
                    <Icon icon="heroicons:briefcase" />
                  </span>
                  <div>
                    <p className="circular-detail-reference">
                      {details.cId || `#${id}`}
                    </p>
                    <h2>{display(details.cName)}</h2>
                    <div className="circular-detail-tags">
                      <span>{display(details.campaignType)}</span>
                      <span>{display(details.jobType)}</span>
                    </div>
                  </div>
                </div>
                <span
                  className="circular-detail-status"
                  data-status={status.toLowerCase()}
                >
                  <i />
                  {status}
                </span>
              </section>
              <div className="circular-detail-stats">
                {[
                  ["heroicons:users", "Openings", details.vacancy],
                  [
                    "heroicons:calendar-days",
                    "Posted on",
                    formatDate(details.postDate),
                  ],
                  [
                    "heroicons:clock",
                    "Applications close",
                    formatDate(details.lastDate),
                  ],
                  ["heroicons:banknotes", "Salary range", details.salaryRange],
                ].map(([icon, label, value]) => (
                  <div key={label}>
                    <Icon icon={icon} />
                    <div>
                      <p>{label}</p>
                      <strong>{display(value)}</strong>
                    </div>
                  </div>
                ))}
              </div>
              <div className="circular-detail-grid">
                <DetailSection
                  title="Team & ownership"
                  icon="heroicons:building-office"
                  items={[
                    ["Department", details.department?.name],
                    ["Designation", details.designation?.name],
                    ["Assigned by", assignedBy],
                    ["Created by", details.crBy],
                  ]}
                />
                <DetailSection
                  title="Candidate requirements"
                  icon="heroicons:academic-cap"
                  items={[
                    ["Education", details.education],
                    ["Qualification", details.qualification],
                    ["Age range", details.age],
                    ["Experience", details.experience],
                  ]}
                />
                <section className="circular-detail-section circular-detail-description">
                  <header>
                    <Icon icon="heroicons:document-text" />
                    <h2>Job description</h2>
                  </header>
                  <p>{display(details.description)}</p>
                </section>
              </div>
            </>
          )
        )}
      </div>
      {printFrame}
    </>
  );
}

export default function CircularDetails() {
  const { id } = useParams();
  return <DetailsContent key={id} id={id} />;
}
