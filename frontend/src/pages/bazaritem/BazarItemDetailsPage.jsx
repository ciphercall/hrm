import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import usePrintView from "@/hooks/usePrintView";
import BazarItemService from "@/services/BazarItemService";
import { Back, Section } from "../bazar/BazarCommon";
export default function BazarItemDetailsPage() {
  const { id } = useParams(),
    [row, setRow] = useState(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: "Bazar item details",
    printStyles:
      "@page{size:A4 portrait;margin:8mm}.employee-detail-section{background:white!important;color:black!important;padding:12px;border:1px solid #bbb}.employee-detail-section dd{color:black}.employee-detail-section dt{color:#555}",
  });
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new BazarItemService()
      .getOne(id)
      .then((r) => {
        if (!r?.id) throw Error();
        if (active) setRow(r);
      })
      .catch(() => {
        if (active) setError("Unable to load item. Please retry.");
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
          <h1>BAZAR ITEM DETAILS</h1>
          <p>Item information and purchase unit.</p>
        </div>
        <div className="employee-heading-actions">
          <Back to="/bazaritem" />
          <Renderer permissions={[permissions.bazarItem.print]}>
            <button
              type="button"
              className="employee-button"
              onClick={printView}
              disabled={loading || !!error || !row}
            >
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.bazarItem.update]}>
            <Link
              className="employee-button primary"
              to={"/bazaritem-update/" + id}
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
          <div className="employee-detail-grid">
            <Section
              title="Item information"
              fields={[
                ["ID", row.id],
                ["Item name", row.itemName],
                ["Unit", row.unit],
              ]}
            />
            <Section title="Notes" fields={[["Note", row.note]]} />
          </div>
        </div>
      )}
      {printFrame}
    </div>
  );
}
