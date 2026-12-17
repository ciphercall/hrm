import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import usePrintView from "@/hooks/usePrintView";
import LoanPaymentService from "@/services/LoanPaymentService";
import { Back, Section } from "../bazar/BazarCommon";
import {
  value,
  money,
  person,
  sectorName,
  dateLabel,
} from "../bazar/bazarFields";
import { detailFields, employeeName } from "./paymentFields";
import "./Payment.css";
export default function PaymentDetailsPage() {
  const { id } = useParams(),
    [row, setRow] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: "Bazar deposit details",
    printStyles:
      "@page{size:A4 portrait;margin:8mm}.employee-detail-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.employee-detail-section,.employee-profile{background:white!important;color:black!important;border:1px solid #bbb;padding:10px;break-inside:avoid}.employee-detail-section dt{color:#555}.employee-detail-section dd{color:black;font-size:11px}",
  });
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new LoanPaymentService()
      .getOne(id)
      .then((data) => {
        if (!data?.id) throw Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active) setError("Unable to load deposit details. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, retry]);
  const groups = [
    [
      "Payment",
      [
        ["Payment ID", id],
        ["Employee", employeeName(row || {})],
        ["Employee ID", row?.employee?.emp_id],
        ["Date", dateLabel(row?.date)],
        ["Amount", money(row?.amount)],
        ["Payment method", row?.paymentMethod],
        ["Status", row?.status],
      ],
    ],
    [
      "Loan & approval",
      detailFields.map((f) => [f.label, row ? f.value(row) : "—"]),
    ],
  ];
  return (
    <div className="employee-details-page deposit-page">
      <header className="employee-page-heading">
        <div>
          <h1>LOAN PAYMENT DETAILS</h1>
          <p>Transaction, amounts and approval information.</p>
        </div>
        <div className="employee-heading-actions">
          <Back to="/payloan" />
          <Renderer permissions={[permissions.loanPayment.print]}>
            <button
              type="button"
              className="employee-button"
              disabled={loading || !row || !!error}
              onClick={printView}
            >
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.loanPayment.update]}>
            <Link
              className="employee-button primary"
              to={"/payloan-update/" + id}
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
        <div ref={printRef}>
          <section className="employee-profile">
            <div>
              <h2>{employeeName(row)}</h2>
              <p>
                {value(row.loan?.loanId || id)} · {dateLabel(row.date)}
              </p>
            </div>
            <span>{value(row.status)}</span>
          </section>
          <div className="employee-detail-grid">
            {groups.map(([title, fields]) => (
              <Section key={title} title={title} fields={fields} />
            ))}
          </div>
        </div>
      )}
      {printFrame}
    </div>
  );
}
