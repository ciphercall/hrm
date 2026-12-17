import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import PunishmentService from "@/services/PunishmentService";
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
  money,
} from "./punishmentFields";
import "../employees/css/Employees.css";
import "@/components/ui/BackButton.css";
import "./Punishment.css";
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
export function PunishmentDetailsContent({ row }) {
  return (
    <>
      <section className="employee-profile">
        <span className="employee-eyebrow">PUNISHMENT #{row.id}</span>
        <div>
          <h2>{employeeName(row)}</h2>
          <p>
            {value(row.punishmentType)} · {dateLabel(row.date)}
          </p>
        </div>
        <span className="employee-status">{value(row.status)}</span>
      </section>
      <div className="employee-detail-grid">
        <Section
          title="Employee & schedule"
          fields={[
            ["Employee", employeeLabel(row)],
            ["Date", dateLabel(row.date)],
          ]}
        />
        <Section
          title="Punishment"
          fields={[
            ["Punishment type", row.punishmentType],
            [
              "Amount",
              row.punishmentAmount == null || row.punishmentAmount === ""
                ? "—"
                : money(row.punishmentAmount),
            ],
          ]}
        />
        <Section title="Offense" fields={[["Offense", row.offense]]} />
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
    title: row ? `Punishment · ${employeeName(row)}` : "Punishment details",
    printStyles:
      "@page { size:A4 portrait; margin:8mm; } .employee-profile,.employee-detail-section { background:white; color:black; border:1px solid #bbb; break-inside:avoid; } .employee-detail-section dt { color:#555; } .shared-print-signatures { margin-top:20pt; }",
  });
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new PunishmentService()
      .getOne(id)
      .then((data) => {
        if (!data) throw Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active) setError("Unable to load this punishment. Please retry.");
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
          <h1>Punishment details</h1>
          <p>Employee offense, amount, schedule and approval information.</p>
        </div>
        <div className="employee-heading-actions">
          <Link className="employee-button back-arrow-button" to="/punishments">
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </Link>
          <Renderer permissions={[permissions.punishment.print]}>
            <button
              className="employee-button"
              onClick={printView}
              disabled={!row || loading}
            >
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.punishment.update]}>
            <Link
              className="employee-button primary"
              to={`/punishment-edit/${id}`}
            >
              <Icon icon="heroicons:pencil-square" />
              Edit
            </Link>
          </Renderer>
        </div>
      </header>
      {loading ? (
        <div role="status" className="employee-form-skeleton">
          Loading punishment details…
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
          <div ref={printRef} className="employee-print-view bank-print-view">
            <PunishmentDetailsContent row={row} />
          </div>
        )
      )}
      {printFrame}
    </div>
  );
}
export default function PunishmentDetails() {
  const { id } = useParams();
  return <View key={id} id={id} />;
}
