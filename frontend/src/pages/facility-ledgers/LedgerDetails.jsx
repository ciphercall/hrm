import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import EmpFacLedgerService from "@/services/EmpFacLedgerService";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import usePrintView from "@/hooks/usePrintView";
import {
  employeeName,
  value,
  dateLabel,
  person,
  snapshotFields,
} from "./ledgerFields";
import "../employees/css/Employees.css";
import "@/components/ui/BackButton.css";
import "./Ledger.css";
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
export function LedgerDetailsContent({ row }) {
  const fields = (keys) =>
    snapshotFields
      .filter((field) => keys.includes(field.key))
      .map((field) => [field.label, field.value(row)]);
  return (
    <>
      <section className="employee-profile">
        <span className="employee-eyebrow">LEDGER #{row.id}</span>
        <div>
          <h2>{employeeName(row)}</h2>
          <p>Employee facility history</p>
        </div>
        <span className="employee-status">{value(row.status)}</span>
      </section>
      <div className="employee-detail-grid">
        <Section
          title="Ledger activity"
          fields={[
            ["Transfer ID", row.transferId],
            ["Transfer date", dateLabel(row.transferDate)],
            ["Increment ID", row.incrementId],
            ["Increment date", dateLabel(row.incrementDate)],
            ["Created by", person(row.crBy)],
            ["Status", row.status],
          ]}
        />
        <Section
          title="Employment snapshot"
          fields={fields([
            "companyName",
            "sectorName",
            "designationName",
            "departmentName",
            "shiftName",
            "employeeType",
            "fDate",
            "jDate",
            "probationPeriod",
          ])}
        />
        <Section
          title="Salary & allowances"
          fields={fields([
            "sGross",
            "basics",
            "houses",
            "medicals",
            "foods",
            "mobileBill",
          ])}
        />
        <Section
          title="Charges & notes"
          fields={fields([
            "mess",
            "quarter",
            "serviceBill",
            "loanF",
            "tax",
            "others",
            "othersPayable",
            "note",
          ])}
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
    title: row ? `Ledger · ${employeeName(row)}` : "Facility ledger details",
    printStyles:
      "@page { size:A4 portrait; margin:8mm; } .employee-profile,.employee-detail-section { background:white; color:black; border:1px solid #bbb; break-inside:avoid; } .employee-detail-section dt { color:#555; font-size:8pt; } .employee-detail-section dd { font-size:9pt; } .employee-detail-section { padding:8pt; } .shared-print-signatures { margin-top:20pt; }",
  });
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new EmpFacLedgerService()
      .getOne(id)
      .then((data) => {
        if (!data) throw Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active) setError("Unable to load this ledger. Please retry.");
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
          <h1>Facility ledger details</h1>
          <p>Facility history, employment snapshot, salary and charges.</p>
        </div>
        <div className="employee-heading-actions">
          <Link
            className="employee-button back-arrow-button"
            to="/emp-fac-ledger"
          >
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </Link>
          <Renderer permissions={[permissions.employeeFacility.print]}>
            <button
              className="employee-button"
              onClick={printView}
              disabled={!row || loading}
            >
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </Renderer>
        </div>
      </header>
      {loading ? (
        <div role="status" className="employee-form-skeleton">
          Loading ledger details…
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
          <div ref={printRef} className="employee-print-view ledger-print-view">
            <LedgerDetailsContent row={row} />
          </div>
        )
      )}
      {printFrame}
    </div>
  );
}
export default function LedgerDetails() {
  const { id } = useParams();
  return <View key={id} id={id} />;
}
