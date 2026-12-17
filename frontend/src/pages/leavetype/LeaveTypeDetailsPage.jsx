import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import LeaveTypeService from "@/services/LeaveTypeService";
import usePrintView from "@/hooks/usePrintView";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import { text, yes, name } from "./leaveTypeFields";
import "../employees/css/Employees.css";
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
export default function LeaveTypeDetailsPage() {
  const { id } = useParams(),
    [row, setRow] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: row ? name(row) : "Leave type details",
    printStyles:
      "@page{size:A4 portrait;margin:8mm}.employee-profile,.employee-detail-section{background:white;color:black;border:1px solid #bbb;break-inside:avoid}.employee-detail-section dt{color:#555}",
  });
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new LeaveTypeService()
      .getOne(id)
      .then((data) => {
        if (!data?.id) throw Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active) setError("Unable to load leave type.");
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
        <h1>LEAVE TYPE DETAILS</h1>
        <div className="employee-heading-actions">
          <Link className="employee-button back-arrow-button" to="/leave-types">
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </Link>
          <Renderer permissions={[permissions.leaveType.read]}>
            <button
              className="employee-button"
              disabled={loading || !row || !!error}
              onClick={printView}
            >
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.leaveType.update]}>
            <Link
              className="employee-button primary"
              to={`/leave-type-edit/${id}`}
            >
              Edit
            </Link>
          </Renderer>
        </div>
      </header>
      {loading ? (
        <p role="status">Loading details…</p>
      ) : error ? (
        <div role="alert" className="employee-error">
          {error}
          <button onClick={() => setRetry((n) => n + 1)}>Retry</button>
        </div>
      ) : (
        <div ref={printRef} className="employee-print-view">
          <section className="employee-profile">
            <span className="employee-eyebrow">LEAVE TYPE #{row.id}</span>
            <div>
              <h2>{name(row)}</h2>
              <p>{text(row.code)}</p>
            </div>
            <span>{text(row.status)}</span>
          </section>
          <div className="employee-detail-grid">
            <Section
              title="Leave type"
              fields={[
                ["Name", row.lName],
                ["Code", row.code],
                ["Company", row.company?.nameEn || row.company?.name],
              ]}
            />
            <Section
              title="Entitlement"
              fields={[
                ["Days", row.days],
                ["Paid", yes(row.isPaid) ? "Yes" : "No"],
              ]}
            />
            <Section
              title="Balance rules"
              fields={[
                ["Reset yearly", yes(row.resetYearly) ? "Yes" : "No"],
                ["Allow negative", yes(row.allowNegative) ? "Yes" : "No"],
                ["Status", row.status],
              ]}
            />
            <Section
              title="Description"
              fields={[["Description", row.description]]}
            />
          </div>
        </div>
      )}
      {printFrame}
    </div>
  );
}
