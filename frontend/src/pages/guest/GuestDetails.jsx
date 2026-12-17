import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import GuestService from "@/services/GuestService";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import usePrintView from "@/hooks/usePrintView";
import {
  guestName,
  value,
  sectorNames,
  dateLabel,
  person,
  hasMeal,
} from "./guestFields";
import "../employees/css/Employees.css";
import "@/components/ui/BackButton.css";
import "./Guest.css";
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
export function GuestDetailsContent({ row }) {
  return (
    <>
      <section className="employee-profile">
        <span className="employee-eyebrow">{value(row.guestId)}</span>
        <div>
          <h2>{guestName(row)}</h2>
          <p>
            {value(row.guestType)} · {value(row.guestPhoneNumber)}
          </p>
        </div>
        <span className="employee-status">{value(row.status)}</span>
      </section>
      <div className="employee-detail-grid">
        <Section
          title="Guest information"
          fields={[
            ["Guest ID", row.guestId],
            ["Guest name", row.guestName],
            ["Phone number", row.guestPhoneNumber],
            ["Guest type", row.guestType],
          ]}
        />
        <Section
          title="Visit & sectors"
          fields={[
            ["Sectors", sectorNames(row)],
            ["Come from", row.comeFrom],
            ["Arrival", dateLabel(row.comeDate)],
            ["Departure", dateLabel(row.goDate)],
          ]}
        />
        <Section
          title="Meal & approval"
          fields={[
            ["Guest meal", hasMeal(row) ? "Yes" : "No"],
            ["Status", row.status],
            ["Created by", person(row.crBy)],
            ["Approved by", person(row.appBy)],
          ]}
        />
        <Section
          title="Details & notes"
          fields={[
            ["Guest details", row.guestDetails],
            ["Note", row.note],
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
    title: row ? `Guest · ${guestName(row)}` : "Guest details",
    printStyles:
      "@page { size:A4 portrait; margin:8mm; } .employee-profile,.employee-detail-section { background:white; color:black; border:1px solid #bbb; break-inside:avoid; } .employee-detail-section dt { color:#555; } .shared-print-signatures { margin-top:20pt; }",
  });
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new GuestService()
      .getOne(id)
      .then((data) => {
        if (!data) throw Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active) setError("Unable to load this guest. Please retry.");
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
          <h1>Guest details</h1>
          <p>Guest identity, visit dates, meal and approval information.</p>
        </div>
        <div className="employee-heading-actions">
          <Link className="employee-button back-arrow-button" to="/guest">
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </Link>
          <Renderer permissions={[permissions.guest.print]}>
            <button
              className="employee-button"
              onClick={printView}
              disabled={!row || loading}
            >
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.guest.update]}>
            <Link className="employee-button primary" to={`/guest-edit/${id}`}>
              <Icon icon="heroicons:pencil-square" />
              Edit
            </Link>
          </Renderer>
        </div>
      </header>
      {loading ? (
        <div role="status" className="employee-form-skeleton">
          Loading guest details…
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
          <div ref={printRef} className="employee-print-view guest-print-view">
            <GuestDetailsContent row={row} />
          </div>
        )
      )}
      {printFrame}
    </div>
  );
}
export default function GuestDetails() {
  const { id } = useParams();
  return <View key={id} id={id} />;
}
