import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import NewLeaveAdjustmentService from "@/services/NewLeaveAdjustmentService";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import usePrintView from "@/hooks/usePrintView";
import { text, employeeName, leaveType, dateLabel } from "./adjustmentFields";
import "@/components/ui/BackButton.css";
function Section({ title, fields }) {
  return (
    <section className="employee-detail-section">
      <h2>{title}</h2>
      <dl>
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{text(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
function Content({ row, onBack }) {
  const { printRef, printView, printFrame } = usePrintView({
    title: `Leave adjustment · ${employeeName(row)}`,
    printStyles:
      "@page{size:A4 portrait;margin:8mm;} .employee-profile,.employee-detail-section{background:white;color:black;border:1px solid #bbb;break-inside:avoid;} .employee-detail-section dt{color:#555;}",
  });
  return (
    <div className="employee-details-page">
      <header className="employee-page-heading">
        <div>
          <h1>LEAVE ADJUSTMENT DETAILS</h1>
          <p>Employee leave transactions and supporting references.</p>
        </div>
        <div className="employee-heading-actions">
          <button
            className="employee-button back-arrow-button"
            onClick={onBack}
          >
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </button>
          <Renderer permissions={[permissions.newLeaveAdjustment.print]}>
            <button className="employee-button" onClick={printView}>
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.newLeaveAdjustment.update]}>
            <Link
              className="employee-button primary"
              to={`/new-leave-adjustment-edit/${row.id}`}
            >
              <Icon icon="heroicons:pencil-square" />
              Edit
            </Link>
          </Renderer>
        </div>
      </header>
      <div ref={printRef} className="employee-print-view">
        <section className="employee-profile">
          <span className="employee-eyebrow">ADJUSTMENT #{row.id}</span>
          <div>
            <h2>{employeeName(row)}</h2>
            <p>
              {text(row.employee?.emp_id)} · {leaveType(row)}
            </p>
          </div>
          <strong>{text(row.adjustmentDays)} days</strong>
        </section>
        <div className="employee-detail-grid">
          <Section
            title="Employee"
            fields={[
              ["Employee", employeeName(row)],
              ["Employee ID", row.employee?.emp_id],
              ["Model ID", row.employee?.id],
            ]}
          />
          <Section
            title="Leave period"
            fields={[
              ["Leave year", row.newLeaveYear?.year],
              ["Leave type", leaveType(row)],
              ["Status", row.status],
            ]}
          />
          <Section
            title="Adjustment"
            fields={[
              ["Days", row.adjustmentDays],
              ["Reason", row.reason],
              ["Adjusted by", row.adjustedBy],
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
      </div>
      {printFrame}
    </div>
  );
}

export default function NewLeaveAdjustmentDetails() {
  const { id } = useParams(),
    [row, setRow] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new NewLeaveAdjustmentService()
      .getOne(id)
      .then((data) => {
        if (!data?.id) throw Error("Not found");
        if (active) setRow(data);
      })
      .catch((cause) => {
        if (active)
          setError(
            cause?.response?.data?.message || "Unable to load adjustment."
          );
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
      {loading ? (
        <p role="status">Loading adjustment…</p>
      ) : error ? (
        <div className="employee-error" role="alert">
          {error}
          <button onClick={() => setRetry((n) => n + 1)}>Retry</button>
        </div>
      ) : (
        <Content row={row} onBack={() => window.history.back()} />
      )}
    </div>
  );
}
