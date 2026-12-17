import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import EmployeeTransferService from "@/services/EmployeeTransferService";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import usePrintView from "@/hooks/usePrintView";
import { employeeName } from "./transferFields";
import DetailsContent from "./components/TransferDetailsContent";
import "../employees/css/Employees.css";
import "@/components/ui/BackButton.css";
import "./EmployeeTransfer.css";

// Encapsulated status/modal view-ও একই details layout ব্যবহার করে।
export { DetailsContent as TransferDetailsContent };
function View({ id }) {
  const [row, setRow] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: row
      ? `Employee transfer · ${employeeName(row)}`
      : "Employee transfer details",
    printStyles:
      "@page { size:A4 portrait; margin:8mm; } .employee-profile,.employee-detail-section { background:white; color:black; border:1px solid #bbb; break-inside:avoid; } .employee-detail-section dt { color:#555; } .shared-print-signatures { margin-top:20pt; }",
  });
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new EmployeeTransferService()
      .getOne(id)
      .then((data) => {
        if (!data) throw Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active) setError("Unable to load this transfer. Please retry.");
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
          <h1>Employee transfer details</h1>
          <p>Employee, destination, schedule and approval information.</p>
        </div>
        <div className="employee-heading-actions">
          <Link
            className="employee-button back-arrow-button"
            to="/employee-transfers"
          >
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </Link>
          <Renderer permissions={[permissions.employeeTransfer.print]}>
            <button
              className="employee-button"
              onClick={printView}
              disabled={!row || loading}
            >
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.employeeTransfer.update]}>
            <Link
              className="employee-button primary"
              to={`/employee-transfer-edit/${id}`}
            >
              <Icon icon="heroicons:pencil-square" />
              Edit
            </Link>
          </Renderer>
        </div>
      </header>
      {loading ? (
        <div role="status" className="employee-form-skeleton">
          Loading transfer details…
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
            className="employee-print-view transfer-print-view"
          >
            <DetailsContent row={row} />
          </div>
        )
      )}
      {printFrame}
    </div>
  );
}
export default function EmployeeTransferDetails() {
  const { id } = useParams();
  return <View key={id} id={id} />;
}
