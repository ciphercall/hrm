import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import CandidateService from "@/services/CandidateService";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import usePrintView from "@/hooks/usePrintView";
import CandidateImage from "./CandidateImage";
import { candidateName, value, dateLabel, fileUrl } from "./candidateFields";
import "../employees/css/Employees.css";
import "@/components/ui/BackButton.css";
import "./Candidate.css";
function Section({ title, fields }) {
  return (
    <section className="employee-detail-section">
      <h2>{title}</h2>
      <dl>
        {fields.map(([label, input]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{React.isValidElement(input) ? input : value(input)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
export function CandidateDetailsContent({ row }) {
  const cv = fileUrl(row.cvFile);
  return (
    <>
      <section className="employee-profile">
        <CandidateImage
          src={row.image}
          gender={row.gender}
          className="candidate-profile-photo"
        />
        <div>
          <span className="employee-eyebrow">{value(row.candidateCode)}</span>
          <h2>{candidateName(row)}</h2>
          <p>
            {value(row.email)} · {value(row.phoneNumber)}
          </p>
        </div>
        <span className="employee-status">{value(row.status)}</span>
      </section>
      <div className="employee-detail-grid">
        <Section
          title="Recruitment & contact"
          fields={[
            ["Candidate code", row.candidateCode],
            ["Recruitment circular", row.circular?.cName],
            ["Circular code", row.circular?.cId],
            ["Phone number", row.phoneNumber],
            ["Email", row.email],
            ["Created by", row.crBy],
          ]}
        />
        <Section
          title="Personal information"
          fields={[
            ["Date of birth", dateLabel(row.birthDate)],
            ["Gender", row.gender],
            ["Blood group", row.bloodGroup],
            ["Marital status", row.maritalStatus],
            ["NID number", row.nid],
          ]}
        />
        <Section
          title="Qualifications & documents"
          fields={[
            ["Education", row.education],
            ["Experience", row.experience],
            ["Expected salary", row.expectedSalary],
            [
              "CV file",
              cv ? (
                <a
                  href={cv}
                  className="candidate-file-link"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View CV
                </a>
              ) : (
                "No CV available"
              ),
            ],
            ["Status", row.status],
          ]}
        />
        <Section
          title="Family & address"
          fields={[
            ["Father’s name", row.fathersName],
            ["Mother’s name", row.mothersName],
            ["Family number", row.familyNumber],
            ["Present address", row.presentAddress],
            ["Permanent address", row.permanentAddress],
          ]}
        />
      </div>
    </>
  );
}
function View({ id }) {
  const [row, setRow] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: row ? `Candidate · ${candidateName(row)}` : "Candidate details",
    printStyles:
      "@page { size: A4 portrait; margin: 8mm; } .employee-profile, .employee-detail-section { background: white; color: black; border: 1px solid #bbb; break-inside: avoid; } .employee-detail-section dt { color: #555; } .shared-print-signatures { margin-top: 20pt; }",
  });
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new CandidateService()
      .getOne(id)
      .then((data) => {
        if (!data) throw Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active) setError("Unable to load this candidate. Please retry.");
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
          <h1>Candidate details</h1>
          <p>Recruitment, personal information and candidate qualifications.</p>
        </div>
        <div className="employee-heading-actions">
          <Link className="employee-button back-arrow-button" to="/candidate">
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </Link>
          <Renderer permissions={[permissions.candidate.print]}>
            <button
              className="employee-button"
              onClick={printView}
              disabled={!row || loading}
            >
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.candidate.update]}>
            <Link
              className="employee-button primary"
              to={`/update-candidate/${id}`}
            >
              <Icon icon="heroicons:pencil-square" />
              Edit
            </Link>
          </Renderer>
        </div>
      </header>
      {loading ? (
        <div className="employee-form-skeleton" role="status">
          Loading candidate details…
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} />
          ))}
        </div>
      ) : error ? (
        <div className="employee-error" role="alert">
          {error}
          <button
            type="button"
            onClick={() => setRetry((current) => current + 1)}
          >
            Retry
          </button>
        </div>
      ) : (
        row && (
          <div
            ref={printRef}
            className="employee-print-view candidate-print-view"
          >
            <CandidateDetailsContent row={row} />
          </div>
        )
      )}
      {printFrame}
    </div>
  );
}
export default function CandidateDetails() {
  const { id } = useParams();
  return <View key={id} id={id} />;
}
