import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import usePrintView from "@/hooks/usePrintView";
import LoanService from "@/services/LoanService";
import { Back, Section } from "../bazar/BazarCommon";
import { value, money, person, dateLabel } from "../bazar/bazarFields";
import { detailFields, employeeName } from "./loanFields";
import "./Loan.css";

const printStyles =
  "@page{size:A4 portrait;margin:8mm}.employee-detail-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.employee-detail-section,.employee-profile{background:white!important;color:black!important;border:1px solid #bbb;padding:10px;break-inside:avoid}.employee-detail-section dt{color:#555}.employee-detail-section dd{color:black;font-size:11px}";

/** Collects primary loan values and the expanded approval fields for display. */
function loanDetailGroups(row, id) {
  return [
    [
      "Loan",
      [
        ["Loan ID", row?.loanId || id],
        ["Employee", employeeName(row || {})],
        ["Employee ID", row?.employee?.emp_id],
        ["Type", row?.loanType],
        ["Date", dateLabel(row?.loanAddDate)],
        ["Amount", money(row?.amount)],
      ],
    ],
    [
      "Installments & approval",
      detailFields.map((field) => [field.label, row ? field.value(row) : "—"]),
    ],
  ];
}

/** Renders the loan identity and current status above the detailed fields. */
function LoanProfile({ row, id }) {
  return (
    <section className="employee-profile">
      <div>
        <h2>{employeeName(row)}</h2>
        <p>
          {value(row.loanId || id)} · {dateLabel(row.loanAddDate)}
        </p>
      </div>
      <span>{value(row.status)}</span>
    </section>
  );
}

/** Renders navigation and permission-aware print/edit actions for a loan. */
function LoanDetailsHeader({ id, loading, row, error, printView }) {
  return (
    <header className="employee-page-heading">
      <div>
        <h1>LOAN DETAILS</h1>
        <p>Transaction, amounts and approval information.</p>
      </div>
      <div className="employee-heading-actions">
        <Back to="/loan" />
        <Renderer permissions={[permissions.loan.print]}>
          <button
            type="button"
            className="employee-button"
            disabled={loading || !row || !!error}
            onClick={printView}
          >
            Print
          </button>
        </Renderer>
        <Renderer permissions={[permissions.loan.update]}>
          <Link className="employee-button primary" to={`/loan-update/${id}`}>
            Edit
          </Link>
        </Renderer>
      </div>
    </header>
  );
}

/** Loads one loan record and exposes retry, print, and edit actions. */
export default function LoanDetailsPage() {
  const { id } = useParams();
  const [row, setRow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: "Bazar deposit details",
    printStyles,
  });

  // Fetch the record for the route and ignore responses after navigation.
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    new LoanService()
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

  const groups = loanDetailGroups(row, id);

  return (
    <div className="employee-details-page deposit-page">
      <LoanDetailsHeader
        id={id}
        loading={loading}
        row={row}
        error={error}
        printView={printView}
      />
      {loading ? (
        <p role="status">Loading details…</p>
      ) : error ? (
        <div role="alert" className="employee-error">
          {error}
          <button onClick={() => setRetry((count) => count + 1)}>Retry</button>
        </div>
      ) : (
        <div ref={printRef}>
          <LoanProfile row={row} id={id} />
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
