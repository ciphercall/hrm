import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ContractPaymentService from "@/services/ContractPaymentService";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import usePrintView from "@/hooks/usePrintView";
import ContractualPaymentRecordView from "./ContractualPaymentRecordView";
import "@/pages/employees/css/Employees.css";
import "@/components/ui/BackButton.css";
import "./ContractualPaymentDetails.css";

export default function ContractualPaymentDetails({ printRoute = false }) {
  const { id } = useParams();
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: `Contractual payment details · ${id}`,
    signatures: ["Prepared By", "Authorized By", "Managing Director"],
    printStyles: `@page { size: A4 landscape; margin: 8mm; }
      .contractual-payment-record { color: #111; }
      .contractual-payment-record .employee-profile, .contractual-payment-record .employee-detail-section { background: white; color: #111; border: 1px solid #bbb; box-shadow: none; }
      .contractual-payment-record .employee-profile { padding: 8pt; margin-bottom: 8pt; }
      .contractual-payment-record .employee-detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8pt; margin-bottom: 8pt; }
      .contractual-payment-record .employee-detail-section { padding: 8pt; }
      .contractual-payment-record .employee-detail-section h2 { color: #111; font-size: 11pt; }
      .contractual-payment-record .employee-detail-section dt { color: #555; font-size: 8pt; }
      .contractual-payment-record .employee-detail-section dd { color: #111; font-size: 9pt; }
      .contractual-payment-record .employee-status { color: #111; background: white; border: 1px solid #bbb; }
      .contractual-payment-scroll { overflow: visible; }
      .contractual-payment-scroll table { min-width: 0; width: 100%; table-layout: fixed; }
      .contractual-payment-scroll th, .contractual-payment-scroll td { padding: 5pt 3pt; font-size: 8pt; color: #111; background: white; border: 1px solid #999; }
      .contractual-payment-scroll small { color: #444; }
      .contractual-payment-scroll tr { break-inside: avoid; }
      .contractual-payment-scroll thead { display: table-header-group; }
      .contractual-payment-scroll tfoot { display: table-row-group; }
      .contractual-payment-scroll .payment-print-signature { display: table-cell; }
      .contractual-payment-scroll col.payment-print-signature { display: table-column; }
      .shared-print-signatures { margin-top: 24pt; }`,
  });
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new ContractPaymentService()
      .getOne(id)
      .then((data) => {
        if (!data) throw new Error("Payment record not found.");
        if (active) setRecord(data);
      })
      .catch((cause) => {
        if (active)
          setError(
            cause?.response?.data?.message ||
              "Unable to load payment details. Please retry."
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
    <div className="employee-details-page contractual-payment-details-page">
      <header className="employee-page-heading">
        <div>
          <span className="employee-eyebrow">CONTRACTUAL PAYMENTS</span>
          <h1>Payment details</h1>
          <p>Review the work period, worker payments and settlement totals.</p>
        </div>
        <div className="employee-heading-actions">
          <Link
            className="employee-button back-arrow-button"
            to={
              printRoute
                ? `/contractual-payments-details/${id}`
                : "/contractual-payments"
            }
          >
            <Icon icon="heroicons:arrow-left" /> Back
          </Link>
          <Renderer permissions={[permissions.contractualWorkerPayment.print]}>
            <button
              type="button"
              className="employee-button"
              onClick={printView}
              disabled={loading || !!error || !record}
            >
              <Icon icon="heroicons:printer" /> Print
            </button>
          </Renderer>
        </div>
      </header>
      {loading ? (
        <div className="employee-form-skeleton" role="status">
          Loading payment details…
          {Array.from({ length: 4 }, (_, index) => (
            <span key={index} />
          ))}
        </div>
      ) : error ? (
        <div className="employee-error" role="alert">
          {error}
          <button
            type="button"
            onClick={() => setRetry((current) => current + 1)}
          >
            Retry
          </button>
        </div>
      ) : (
        record && (
          <div ref={printRef}>
            <ContractualPaymentRecordView record={record} />
          </div>
        )
      )}
      {printFrame}
    </div>
  );
}
