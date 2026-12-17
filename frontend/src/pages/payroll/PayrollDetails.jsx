import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import PayrollService from "@/services/PayrollService";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import usePrintView from "@/hooks/usePrintView";
import {
  payrollName,
  employeeName,
  money,
  value,
  dateLabel,
  monthLabel,
  personName,
  earningFields,
  deductionFields,
  settlementFields,
} from "./payrollFields";
import "../employees/css/Employees.css";
import "@/components/ui/BackButton.css";
import "./Payroll.css";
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
export function PayrollDetailsContent({ row }) {
  return (
    <>
      <section className="employee-profile">
        <span className="employee-eyebrow">PAYSLIP #{row.id}</span>
        <div>
          <h2>{employeeName(row)}</h2>
          <p>
            {value(row.employee?.emp_id)} · {monthLabel(row.month)}
          </p>
        </div>
        <span className="employee-status">{value(row.status)}</span>
      </section>
      <div className="employee-detail-grid">
        <Section
          title="Employee & payroll"
          fields={[
            ["Sector", row.sector?.name],
            ["Payroll month", monthLabel(row.month)],
            ["Payroll date", dateLabel(row.date)],
            ["Payment method", row.paymentMethod],
            ["Barcode", row.barCode],
            ["Created by", personName(row.crBy)],
            ["Approved by", personName(row.appBy)],
            ["Note", row.note],
          ]}
        />
        <Section
          title="Earnings"
          fields={earningFields.map(([key, label]) => [label, money(row[key])])}
        />
        <Section
          title="Deductions"
          fields={deductionFields.map(([key, label]) => [
            label,
            money(row[key]),
          ])}
        />
        <Section
          title="Settlement"
          fields={settlementFields.map(([key, label]) => [
            label,
            money(row[key]),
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
    title: row ? `Payroll · ${payrollName(row)}` : "Payroll details",
    printStyles:
      "@page { size:A4 portrait; margin:8mm; } .employee-profile,.employee-detail-section { background:white; color:black; border:1px solid #bbb; break-inside:avoid; } .employee-detail-section dt { color:#555; } .shared-print-signatures { margin-top:20pt; }",
  });
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new PayrollService()
      .getOne(id)
      .then((data) => {
        if (!data) throw Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active) setError("Unable to load this payroll. Please retry.");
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
          <h1>Payroll details</h1>
          <p>
            Employee earnings, deductions and payroll settlement information.
          </p>
        </div>
        <div className="employee-heading-actions">
          <Link className="employee-button back-arrow-button" to="/payroll">
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </Link>
          <Renderer permissions={[permissions.payroll.print]}>
            <button
              className="employee-button"
              onClick={printView}
              disabled={!row || loading}
            >
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.payroll.update]}>
            <Link
              className="employee-button primary"
              to={`/update-payroll/${id}`}
            >
              <Icon icon="heroicons:pencil-square" />
              Edit
            </Link>
          </Renderer>
        </div>
      </header>
      {loading ? (
        <div role="status" className="employee-form-skeleton">
          Loading payroll details…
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
            className="employee-print-view payroll-print-view"
          >
            <PayrollDetailsContent row={row} />
          </div>
        )
      )}
      {printFrame}
    </div>
  );
}
export default function PayrollDetails() {
  const { id } = useParams();
  return <View key={id} id={id} />;
}
