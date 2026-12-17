import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import GlobalTable from "@/components/ui/data-table-component/GlobalTable";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import usePrintView from "@/hooks/usePrintView";
import BazarService from "@/services/BazarService";
import { Back, Section } from "./BazarCommon";
import {
  value,
  money,
  sectorName,
  dateLabel,
  person,
  lineTotal,
  subtotal,
} from "./bazarFields";
import "./Bazar.css";
export default function BazarDetailsPage() {
  const { id } = useParams(),
    [row, setRow] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: "Bazar details",
    printStyles:
      "@page{size:A4 portrait;margin:8mm}.employee-detail-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.employee-profile,.employee-detail-section{background:white!important;color:black!important;border:1px solid #bbb;padding:10px;break-inside:avoid}.employee-detail-section dt{color:#555}.employee-detail-section dd{color:black;font-size:11px}.bazar-print-table{display:table!important;width:100%;table-layout:fixed;border-collapse:collapse;font-size:10px;margin-top:12px}.bazar-print-table th,.bazar-print-table td{border:1px solid #777;padding:6px;overflow-wrap:anywhere}.bazar-print-table thead{display:table-header-group}.bazar-print-table tr{break-inside:avoid}",
  });
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new BazarService()
      .getOne(id)
      .then((data) => {
        if (!data?.id) throw Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active) setError("Unable to load bazar. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, retry]);
  const items = row?.bazarDetails || [],
    groups = [
      [
        "Purchase",
        [
          ["Bazar ID", row?.bId || id],
          ["Sector", sectorName(row || {})],
          ["Date", dateLabel(row?.bDate)],
        ],
      ],
      [
        "Amounts",
        [
          ["Subtotal", money(subtotal(items))],
          ["Discount", money(row?.discount)],
          ["Other amount", money(row?.othersAmount)],
          ["Total", money(row?.totalAmount)],
        ],
      ],
      [
        "Approval",
        [
          ["Status", row?.status],
          ["Created by", person(row?.crBy)],
          ["Approved by", person(row?.appBy)],
        ],
      ],
      [
        "Notes",
        [
          ["Note", row?.note],
          [
            "Cumulative amount",
            row?.sumTotalAmount == null ? "—" : money(row.sumTotalAmount),
          ],
        ],
      ],
    ];
  const columns = [
    ["Item", (r) => value(r.itemName || r.item?.itemName || r.itemId)],
    ["Quantity", (r) => value(r.bQty)],
    ["Unit", (r) => value(r.unit)],
    ["Unit price", (r) => money(r.unitPrice)],
    ["Amount", (r) => money(lineTotal(r))],
    ["Note", (r) => value(r.note)],
  ];
  return (
    <div className="employee-details-page bazar-workspace">
      <header className="employee-page-heading">
        <div>
          <h1>BAZAR DETAILS</h1>
          <p>Purchase items, totals and approval information.</p>
        </div>
        <div className="employee-heading-actions">
          <Back to="/bazar" />
          <Renderer permissions={[permissions.bazar.print]}>
            <button
              type="button"
              className="employee-button"
              disabled={loading || !row || !!error}
              onClick={printView}
            >
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.bazar.update]}>
            <Link
              className="employee-button primary"
              to={"/bazar-update/" + id}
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
        <div ref={printRef} className="bazar-print-view">
          <section className="employee-profile">
            <div>
              <h2>{sectorName(row)}</h2>
              <p>
                {value(row.bId || id)} · {dateLabel(row.bDate)}
              </p>
            </div>
            <span>{value(row.status)}</span>
          </section>
          <div className="employee-detail-grid">
            {groups.map(([title, fields]) => (
              <Section key={title} title={title} fields={fields} />
            ))}
          </div>
          <div data-print-hidden className="bazar-viewer">
            <GlobalTable
              title="Purchase Items"
              data={items.map((r, i) => ({ ...r, id: r.id ?? i }))}
              columns={columns.map(([name, selector]) => ({ name, selector }))}
              summary={
                <span>
                  <strong>{items.length}</strong> Items · Subtotal{" "}
                  {money(subtotal(items))}
                </span>
              }
            />
          </div>
          <table className="bazar-print-table">
            <thead>
              <tr>
                {columns.map(([label]) => (
                  <th key={label}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((r, i) => (
                <tr key={i}>
                  {columns.map(([label, format]) => (
                    <td key={label}>{format(r)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {printFrame}
    </div>
  );
}
