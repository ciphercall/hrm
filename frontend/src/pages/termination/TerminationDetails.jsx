import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import TerminationService from "@/services/TerminationService";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import usePrintView from "@/hooks/usePrintView";
import {
  employeeName,
  employeeLabel,
  value,
  person,
  dateLabel,
  sectorName,
  attachmentUrl,
} from "./terminationFields";
import "../employees/css/Employees.css";
import "@/components/ui/BackButton.css";
import "./Termination.css";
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
export function TerminationDetailsContent({ row }) {
  return (
    <>
      <section className="employee-profile">
        <span className="employee-eyebrow">TERMINATION #{row.id}</span>
        <div>
          <h2>{employeeName(row)}</h2>
          <p>
            {value(row.terminationType)} · {sectorName(row)}
          </p>
        </div>
        <span className="employee-status">{value(row.status)}</span>
      </section>
      <div className="employee-detail-grid">
        <Section
          title="Employee & schedule"
          fields={[
            ["Employee", employeeLabel(row)],
            ["Sector", sectorName(row)],
            ["Termination type", row.terminationType],
            ["Notice date", dateLabel(row.noticeDate)],
            ["Termination date", dateLabel(row.terminationDate)],
          ]}
        />
        <Section
          title="Settlement status"
          fields={[
            ["Provident fund", row.pfStatus],
            ["Salary", row.salaryStatus],
            ["Attendance", row.attendanceStatus],
            ["Meal", row.messStatus],
            ["Service", row.serviceStatus],
          ]}
        />
        <section className="employee-detail-section">
          <h2>Notes & document</h2>
          <dl>
            {[
              ["Others", row.others],
              ["Note", row.note],
            ].map(([label, input]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value(input)}</dd>
              </div>
            ))}
            <div>
              <dt>Attachment</dt>
              <dd>
                {attachmentUrl(row) ? (
                  <a
                    href={attachmentUrl(row)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="termination-attachment-link"
                  >
                    View attachment
                  </a>
                ) : (
                  "—"
                )}
              </dd>
            </div>
          </dl>
        </section>
        <Section
          title="Approval"
          fields={[
            ["Status", row.status],
            ["Created by", person(row.crBy)],
            ["Approved by", person(row.appBy)],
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
    title: row ? `Termination · ${employeeName(row)}` : "Termination details",
    printStyles:
      "@page { size:A4 portrait; margin:8mm; } .employee-profile,.employee-detail-section { background:white; color:black; border:1px solid #bbb; break-inside:avoid; } .employee-detail-section dt { color:#555; } .shared-print-signatures { margin-top:20pt; }",
  });
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new TerminationService()
      .getOne(id)
      .then((data) => {
        if (!data) throw Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active) setError("Unable to load this termination. Please retry.");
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
          <h1>Termination details</h1>
          <p>
            Employee termination dates, settlement, documents and approval
            information.
          </p>
        </div>
        <div className="employee-heading-actions">
          <Link className="employee-button back-arrow-button" to="/termination">
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </Link>
          <Renderer permissions={[permissions.termination.print]}>
            <button
              className="employee-button"
              onClick={printView}
              disabled={!row || loading}
            >
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.termination.update]}>
            <Link
              className="employee-button primary"
              to={`/termination-edit/${id}`}
            >
              <Icon icon="heroicons:pencil-square" />
              Edit
            </Link>
          </Renderer>
        </div>
      </header>
      {loading ? (
        <div role="status" className="employee-form-skeleton">
          Loading termination details…
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} />
          ))}
        </div>
      ) : error ? (
        <div role="alert" className="employee-error">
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
            className="employee-print-view termination-print-view"
          >
            <TerminationDetailsContent row={row} />
          </div>
        )
      )}
      {printFrame}
    </div>
  );
}
export default function TerminationDetails() {
  const { id } = useParams();
  return <View key={id} id={id} />;
}
