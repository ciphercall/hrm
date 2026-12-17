import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import NoticeService from "@/services/NoticeService";
import Renderer from "@/components/ui/authorization/Renderer";
import Icon from "@/components/ui/Icon";
import permissions from "@/constant/permissions";
import usePrintView from "@/hooks/usePrintView";
import { noticeName } from "./noticeFields";
import NoticeDetailsContent from "./components/NoticeDetailsContent";
import "../employees/css/Employees.css";
import "@/components/ui/BackButton.css";
import "./Notice.css";
function View({ id }) {
  const [row, setRow] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: row ? `Notice · ${noticeName(row)}` : "Notice details",
    printStyles:
      "@page { size:A4 portrait; margin:8mm; } .employee-profile,.employee-detail-section { background:white; color:black; border:1px solid #bbb; break-inside:avoid; } .employee-profile h2 { font-size:14pt; } .employee-profile p,.employee-status,.employee-detail-section dd { font-size:9pt; } .employee-detail-section h2 { font-size:10pt; } .employee-detail-section dt { color:#555; font-size:8pt; } .shared-print-signatures { margin-top:20pt; }",
  });
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new NoticeService()
      .getOne(id)
      .then((data) => {
        if (!data) throw Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active) setError("Unable to load this notice. Please retry.");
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
          <h1>Notice details</h1>
          <p>Notice scope, schedule, content and approval information.</p>
        </div>
        <div className="employee-heading-actions">
          <Link className="employee-button back-arrow-button" to="/notice">
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </Link>
          <Renderer permissions={[permissions.notice.print]}>
            <button
              className="employee-button"
              onClick={printView}
              disabled={!row || loading}
            >
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.notice.update]}>
            <Link className="employee-button primary" to={`/notice-edit/${id}`}>
              <Icon icon="heroicons:pencil-square" />
              Edit
            </Link>
          </Renderer>
        </div>
      </header>
      {loading ? (
        <div role="status" className="employee-form-skeleton">
          Loading notice details…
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
          <div ref={printRef} className="employee-print-view notice-print-view">
            <NoticeDetailsContent row={row} />
          </div>
        )
      )}
      {printFrame}
    </div>
  );
}
export default function NoticeDetails() {
  const { id } = useParams();
  return <View key={id} id={id} />;
}
