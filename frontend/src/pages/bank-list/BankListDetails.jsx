import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import BankListService from "@/services/BankListService";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import usePrintView from "@/hooks/usePrintView";
import { employeeName, employeeLabel, value, person } from "./bankFields";
import "../employees/css/Employees.css";
import "@/components/ui/BackButton.css";
import "./BankList.css";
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
export function BankListDetailsContent({ row }) {
  return (
    <>
      <section className="employee-profile">
        <span className="employee-eyebrow">BANK ACCOUNT #{row.id}</span>
        <div>
          <h2>{employeeName(row)}</h2>
          <p>
            {value(row.bankName)} · {value(row.bankBranch)}
          </p>
        </div>
        <span className="employee-status">{value(row.status)}</span>
      </section>
      <div className="employee-detail-grid">
        <Section
          title="Employee"
          fields={[
            ["Employee", employeeLabel(row)],
            ["Employee ID", row.employee?.emp_id],
          ]}
        />
        <Section
          title="Bank information"
          fields={[
            ["Bank name", row.bankName],
            ["Bank branch", row.bankBranch],
          ]}
        />
        <Section
          title="Account information"
          fields={[
            ["Account holder", row.accountHolder],
            ["Account number", row.accountNo],
            ["Routing number", row.routingNo],
          ]}
        />
        <Section
          title="Approval & notes"
          fields={[
            ["Status", row.status],
            ["Created by", person(row.crBy)],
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
    title: row ? `Bank account · ${employeeName(row)}` : "Bank account details",
    printStyles:
      "@page { size:A4 portrait; margin:8mm; } .employee-profile,.employee-detail-section { background:white; color:black; border:1px solid #bbb; break-inside:avoid; } .employee-detail-section dt { color:#555; } .shared-print-signatures { margin-top:20pt; }",
  });
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new BankListService()
      .getOne(id)
      .then((data) => {
        if (!data) throw Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active) setError("Unable to load this bank account. Please retry.");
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
          <h1>Bank account details</h1>
          <p>Employee bank details, account information and approval.</p>
        </div>
        <div className="employee-heading-actions">
          <Link className="employee-button back-arrow-button" to="/banklist">
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </Link>
          <Renderer permissions={[permissions.bankList.print]}>
            <button
              className="employee-button"
              onClick={printView}
              disabled={!row || loading}
            >
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.bankList.update]}>
            <Link
              className="employee-button primary"
              to={`/banklist-edit/${id}`}
            >
              <Icon icon="heroicons:pencil-square" />
              Edit
            </Link>
          </Renderer>
        </div>
      </header>
      {loading ? (
        <div role="status" className="employee-form-skeleton">
          Loading bank account details…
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
            <BankListDetailsContent row={row} />
          </div>
        )
      )}
      {printFrame}
    </div>
  );
}
export default function BankListDetails() {
  const { id } = useParams();
  return <View key={id} id={id} />;
}
