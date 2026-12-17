import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ProvidentFundService from "@/services/ProvidentFundService";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import usePrintView from "@/hooks/usePrintView";
import { fundName } from "./providentFundFields";
import ProvidentFundDetailsContent from "./components/ProvidentFundDetailsContent";
import "../employees/css/Employees.css";
import "@/components/ui/BackButton.css";
import "./ProvidentFund.css";

// Details request, print action এবং retry state পরিচালনা করে।
function View({ id }) {
  const [row, setRow] = useState(null),
    [loading, setLoading] = useState(true);
  const [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: row ? `Provident Fund · ${fundName(row)}` : "Provident fund details",
    printStyles:
      "@page { size:A4 portrait; margin:8mm; } .employee-profile,.employee-detail-section { background:white; color:black; border:1px solid #bbb; break-inside:avoid; } .employee-detail-section dt { color:#555; } .shared-print-signatures { margin-top:20pt; }",
  });

  // Record load fail হলে একই 화면ে retry করার সুযোগ দেয়।
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new ProvidentFundService()
      .getOne(id)
      .then((data) => {
        if (!data) throw Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active)
          setError("Unable to load this provident fund. Please retry.");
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
          <h1>Provident fund details</h1>
          <p>
            Contributions, opening and closing balances and approval
            information.
          </p>
        </div>
        <div className="employee-heading-actions">
          <Link
            className="employee-button back-arrow-button"
            to="/provident-fund"
          >
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </Link>
          <Renderer permissions={[permissions.providentFund.print]}>
            <button
              className="employee-button"
              onClick={printView}
              disabled={!row || loading}
            >
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.providentFund.update]}>
            <Link
              className="employee-button primary"
              to={`/provident-fund-edit/${id}`}
            >
              <Icon icon="heroicons:pencil-square" />
              Edit
            </Link>
          </Renderer>
        </div>
      </header>
      {loading ? (
        <div role="status" className="employee-form-skeleton">
          Loading providentFund details…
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
            className="employee-print-view providentFund-print-view"
          >
            <ProvidentFundDetailsContent row={row} />
          </div>
        )
      )}
      {printFrame}
    </div>
  );
}

// URL-এর id-কে details request-এ পাঠায়।
export default function ProvidentFundDetails() {
  const { id } = useParams();
  return <View key={id} id={id} />;
}
