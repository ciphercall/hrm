import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import LeaveService from "@/services/LeaveService";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import usePrintView from "@/hooks/usePrintView";
import {
  employeeName,
  value,
  dateLabel,
  duration,
  documentUrl,
} from "./leaveFields";
import "../employees/css/Employees.css";
import "@/components/ui/BackButton.css";
import "./Leave.css";

const printStyles =
  "@page { size:A4 portrait; margin:8mm; } .employee-profile,.employee-detail-section { background:white; color:black; border:1px solid #bbb; break-inside:avoid; } .employee-detail-section dt { color:#555; } .shared-print-signatures { margin-top:20pt; }";

/** Formats one group of leave values as the shared details definition list. */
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

/** Renders the employee summary and the four leave detail groups. */
export function LeaveDetailsContent({ row }) {
  const document = documentUrl(row);

  return (
    <>
      <section className="employee-profile">
        <span className="employee-eyebrow">LEAVE #{row.id}</span>
        <div>
          <h2>{employeeName(row)}</h2>
          <p>
            {value(row.leaveType?.lName)} · {duration(row)} days
          </p>
        </div>
        <span className="employee-status">{value(row.status)}</span>
      </section>
      <div className="employee-detail-grid">
        <Section
          title="Employee & leave"
          fields={[
            ["Employee", employeeName(row)],
            ["Employee ID", row.employee?.emp_id],
            ["Leave type", row.leaveType?.lName],
          ]}
        />
        <Section
          title="Schedule"
          fields={[
            ["Start date", dateLabel(row.startDate)],
            ["End date", dateLabel(row.endDate)],
            ["Duration", `${duration(row)} days`],
          ]}
        />
        <Section
          title="Reason & documents"
          fields={[
            ["Reason", row.reason],
            ["Note", row.note],
            [
              "Document",
              document ? (
                <a href={document} target="_blank" rel="noopener noreferrer">
                  Open document
                </a>
              ) : (
                "—"
              ),
            ],
          ]}
        />
        <Section
          title="Approval"
          fields={[
            ["Status", row.status],
            ["Created by", row.crBy],
            ["Approved by", row.appBy],
          ]}
        />
      </div>
    </>
  );
}

/** Loads a single leave record and renders its detail and print actions. */
function LeaveDetailsView({ id }) {
  const [row, setRow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: row ? `Leave · ${employeeName(row)}` : "Leave details",
    printStyles,
  });

  // Fetch the requested leave and ignore stale results after route changes.
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    new LeaveService()
      .getOne(id)
      .then((data) => {
        if (!data) throw Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active) setError("Unable to load this leave. Please retry.");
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
          <h1>LEAVE DETAILS</h1>
          <p>Leave scope, schedule, description and approval information.</p>
        </div>
        <div className="employee-heading-actions">
          <Link className="employee-button back-arrow-button" to="/leaves">
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </Link>
          <Renderer permissions={[permissions.leave.print]}>
            <button
              className="employee-button"
              onClick={printView}
              disabled={!row || loading}
            >
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.leave.update]}>
            <Link className="employee-button primary" to={`/leave-edit/${id}`}>
              <Icon icon="heroicons:pencil-square" />
              Edit
            </Link>
          </Renderer>
        </div>
      </header>
      {loading ? (
        <div role="status" className="employee-form-skeleton">
          Loading leave details…
          {Array.from({ length: 6 }, (_, index) => (
            <span key={index} />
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
      ) : row ? (
        <div ref={printRef} className="employee-print-view leave-print-view">
          <LeaveDetailsContent row={row} />
        </div>
      ) : null}
      {printFrame}
    </div>
  );
}

/** Resolves the record id and gives the details view fresh request state. */
export default function LeaveDetails() {
  const { id } = useParams();
  return <LeaveDetailsView key={id} id={id} />;
}
