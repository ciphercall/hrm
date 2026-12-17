import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import InterviewService from "@/services/InterviewService";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import usePrintView from "@/hooks/usePrintView";
import {
  candidateName,
  dateLabel,
  value,
  detailFields,
} from "@/pages/interview/interviewFields";
import "@/pages/employees/css/Employees.css";
import "@/pages/interview/Interview.css";
import "@/components/ui/BackButton.css";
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
function View({ id }) {
  const [row, setRow] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: row ? `Interview · ${candidateName(row)}` : "Interview details",
    printStyles:
      ".employee-detail-section { break-inside: avoid; border: 1px solid #bbb; background: white; color: black; } .employee-profile { background: white; color: black; } .employee-detail-section dt { color: #555; } .shared-print-letterhead { margin-bottom: 6pt; padding-bottom: 6pt; } .shared-print-signatures { margin-top: 20pt; padding: 0 6pt; } @page { size: A4 portrait; margin: 8mm; }",
  });
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new InterviewService()
      .getOne(id)
      .then((data) => {
        if (!data) throw new Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active) setError("Unable to load interview details. Please retry.");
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
          <span className="employee-eyebrow">INTERVIEW MANAGEMENT</span>
          <h1>Interview details</h1>
          <p>Candidate, assessment and selection information.</p>
        </div>
        <div className="employee-heading-actions">
          <Link className="employee-button back-arrow-button" to="/interview">
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </Link>
          <Renderer permissions={[permissions.interview.print]}>
            <button
              className="employee-button"
              onClick={printView}
              disabled={!row || loading}
            >
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.interview.update]}>
            <Link
              className="employee-button primary"
              to={`/interview-update/${id}`}
            >
              <Icon icon="heroicons:pencil-square" />
              Edit
            </Link>
          </Renderer>
        </div>
      </header>
      {loading ? (
        <div className="employee-form-skeleton" role="status">
          Loading interview details…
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
          <button onClick={() => setRetry((current) => current + 1)}>
            Retry
          </button>
        </div>
      ) : (
        row && (
          <div ref={printRef} className="employee-print-view">
            <section className="employee-profile">
              <span className="interview-profile-icon">
                <Icon icon="heroicons:user-circle" />
              </span>
              <div>
                <span className="employee-eyebrow">
                  {row.interviewId || `#${row.id}`}
                </span>
                <h2>{candidateName(row)}</h2>
                <p>
                  {value(row.candidate?.candidateCode)} ·{" "}
                  {dateLabel(row.interviewDate)}
                </p>
              </div>
              <span className="employee-status">{value(row.status)}</span>
            </section>
            <div className="employee-detail-grid">
              <Section
                title="Interview information"
                fields={[
                  ["Candidate", candidateName(row)],
                  ["Candidate code", row.candidate?.candidateCode],
                  ["Company", row.company?.nameEn],
                  ["Sector", row.sector?.name],
                  ["Job position", row.designation?.name],
                  ["Interview date", dateLabel(row.interviewDate)],
                  ["Interviewer", row.interviewer],
                  ["Created by", row.crBy],
                ]}
              />
              <Section
                title="Assessment & marks"
                fields={[
                  ...detailFields
                    .slice(0, 7)
                    .map((field) => [field.label, field.value(row)]),
                  ["Total marks", `${value(row.totalMarks)} / 70`],
                  ["Strength / weakness", row.selection],
                ]}
              />
              <Section
                title="Salary & benefits"
                fields={detailFields
                  .slice(7, 11)
                  .map((field) => [field.label, field.value(row)])}
              />
              <Section
                title="Decision & notes"
                fields={[
                  ["Recommendation", row.recommendation],
                  ["Status", row.status],
                  ["Approved by", row.appBy],
                  ["Notes", row.note],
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
export default function InterviewDetails() {
  const { id } = useParams();
  return <View key={id} id={id} />;
}
