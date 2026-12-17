import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import SectorService from "@/services/SectorService";
import Icon from "@/components/ui/Icon";
import usePrintView from "@/hooks/usePrintView";
import { name, detailFields } from "./sectorFields";
import { sectorCodeOf } from "../../utils/sectorDisplay.js";
import "../employees/css/Employees.css";
import "./Sector.css";

const groups = [
  {
    title: "Sector identity",
    keys: ["sectorCode", "isFarm", "isSalesPoint", "status"],
  },
  {
    title: "Meal service",
    keys: ["isMealProvider", "messName", "providerConsumerRecord"],
  },
  { title: "Description", keys: ["description"] },
];

function SectorSection({ row, title, keys }) {
  const fields = keys
    .map((key) => detailFields.find((field) => field.key === key))
    .filter(Boolean);
  return (
    <section className="employee-detail-section sector-info-section">
      <h2>{title}</h2>
      <dl>
        {fields.map((field) => (
          <div key={field.key}>
            <dt>{field.label}</dt>
            <dd
              className={field.key === "status" ? "sector-detail-status" : ""}
            >
              {field.value(row)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function SectorDetailsPage() {
  const { id } = useParams();
  const [row, setRow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: row ? `Sector · ${name(row)}` : "Sector details",
    printStyles:
      ".sector-profile,.sector-info-section{break-inside:avoid;border:1px solid #bbb;background:#fff;color:#000;box-shadow:none}.sector-profile{margin-bottom:12pt}.sector-profile h2,.sector-info-section h2{color:#000}.sector-profile p,.sector-info-section dd{color:#111}.sector-info-section dt{color:#555}.sector-info-section dl{gap:12pt}@page{size:A4 portrait;margin:8mm}",
  });

  useEffect(() => {
    let active = true;
    setRow(null);
    setLoading(true);
    setError("");
    new SectorService()
      .getOne(id)
      .then((data) => {
        if (!data?.id) throw new Error("Sector not found.");
        if (active) setRow(data);
      })
      .catch(() => {
        if (active) setError("Unable to load sector details. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, retry]);

  return (
    <div className="employee-details-page sector-page">
      <header className="employee-page-heading">
        <div>
          <span className="employee-eyebrow">SECTOR DIRECTORY</span>
          <h1>Sector details</h1>
          <p>Sector type, meal service and registration details.</p>
        </div>
        <div className="employee-heading-actions">
          <Link className="employee-button back-arrow-button" to="/sectors">
            <Icon icon="heroicons:arrow-left" />
            Back
          </Link>
          <Renderer permissions={[permissions.sector.print]}>
            <button
              type="button"
              className="employee-button"
              onClick={printView}
              disabled={!row || loading}
            >
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.sector.update]}>
            <Link className="employee-button primary" to={`/sector-edit/${id}`}>
              <Icon icon="heroicons:pencil-square" />
              Edit
            </Link>
          </Renderer>
        </div>
      </header>

      {error ? (
        <div role="alert" className="employee-error">
          {error}
          <button type="button" onClick={() => setRetry((value) => value + 1)}>
            Retry
          </button>
        </div>
      ) : loading ? (
        <div role="status" className="employee-form-skeleton">
          Loading sector details…
          {Array.from({ length: 3 }, (_, index) => (
            <span key={index} />
          ))}
        </div>
      ) : (
        row && (
          <div ref={printRef} className="employee-print-view">
            <section className="employee-profile sector-profile">
              <div className="sector-profile-mark">
                <Icon icon="heroicons:building-office-2" />
              </div>
              <div>
                <span className="employee-eyebrow">
                  {`SECTOR #${sectorCodeOf(row) ?? row.id}`}
                </span>
                <h2>{name(row)}</h2>
                <p>
                  {row.messName ||
                    row.providerConsumerRecord?.provider?.messName ||
                    "Sector profile"}
                </p>
              </div>
              <span
                className={`employee-status sector-status-badge is-${String(row.status || "unknown").toLowerCase()}`}
              >
                {row.status || "Status unavailable"}
              </span>
            </section>
            <div className="employee-detail-grid sector-detail-grid">
              {groups.map((group) => (
                <SectorSection
                  key={group.title}
                  row={row}
                  title={group.title}
                  keys={group.keys}
                />
              ))}
            </div>
          </div>
        )
      )}
      {printFrame}
    </div>
  );
}
