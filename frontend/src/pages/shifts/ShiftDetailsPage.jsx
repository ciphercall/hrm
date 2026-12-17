import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ShiftService from "@/services/ShiftService";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import usePrintView from "@/hooks/usePrintView";
import { NO_SECTOR_CODE, sectorLabelOf } from "../../utils/sectorDisplay.js";
import "./Shift.css";
const show = (value) => (value == null || value === "" ? "—" : String(value));
const sectorText = (sector) => {
  const label = sectorLabelOf(sector);
  return label === NO_SECTOR_CODE ? "Sector not assigned" : label;
};
function Section({ title, fields, row }) {
  return (
    <section className="employee-detail-section shift-info-section">
      <h2>{title}</h2>
      <dl>
        {fields.map(([label, key, value]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd>{show(value ? value(row) : row[key])}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
export default function ShiftDetailsPage() {
  const { id } = useParams(),
    [row, setRow] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: row ? `Shift · ${row.shiftName || id}` : "Shift details",
    printStyles:
      ".shift-profile,.shift-info-section{break-inside:avoid;border:1px solid #bbb;background:#fff;color:#000;box-shadow:none}.shift-profile{margin-bottom:12pt}.shift-profile h2,.shift-info-section h2{color:#000}.shift-profile p,.shift-info-section dd{color:#111}.shift-info-section dt{color:#555}@page{size:A4 portrait;margin:8mm}",
  });
  useEffect(() => {
    let active = true;
    setRow(null);
    setLoading(true);
    setError("");
    new ShiftService()
      .getOne(id)
      .then((data) => {
        if (!data?.id) throw new Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active) setError("Unable to load shift details. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, retry]);
  return (
    <div className="employee-details-page shift-page">
      <header className="employee-page-heading">
        <div>
          <span className="employee-eyebrow">SHIFT DIRECTORY</span>
          <h1>Shift details</h1>
          <p>Shift assignment and working hours.</p>
        </div>
        <div className="employee-heading-actions">
          <Link className="employee-button back-arrow-button" to="/shifts">
            <Icon icon="heroicons:arrow-left" />
            Back
          </Link>
          <Renderer permissions={[permissions.shift.print]}>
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
          <Renderer permissions={[permissions.shift.update]}>
            <Link className="employee-button primary" to={`/shift-edit/${id}`}>
              <Icon icon="heroicons:pencil-square" />
              Edit
            </Link>
          </Renderer>
        </div>
      </header>
      {error ? (
        <div role="alert" className="employee-error">
          {error}
          <button type="button" onClick={() => setRetry((n) => n + 1)}>
            Retry
          </button>
        </div>
      ) : loading ? (
        <div role="status" className="employee-form-skeleton">
          Loading shift…
          {Array.from({ length: 3 }, (_, i) => (
            <span key={i} />
          ))}
        </div>
      ) : (
        row && (
          <div ref={printRef} className="employee-print-view">
            <section className="employee-profile shift-profile">
              <div className="shift-profile-mark">
                <Icon icon="heroicons:clock" />
              </div>
              <div>
                <span className="employee-eyebrow">SHIFT #{row.id}</span>
                <h2>{row.shiftName || `Shift ${id}`}</h2>
                <p>
                  {row.department?.name || "Department not assigned"} ·{" "}
                  {sectorText(row.sector)}
                </p>
              </div>
            </section>
            <div className="employee-detail-grid shift-detail-grid">
              <Section
                title="Assignment"
                row={row}
                fields={[
                  ["Department", "departmentName", (r) => r.department?.name],
                  ["Sector", "sectorName", (r) => sectorLabelOf(r.sector)],
                ]}
              />
              <Section
                title="Working hours"
                row={row}
                fields={[
                  [
                    "Start time",
                    "startTime",
                    (r) => String(r.startTime || "").slice(0, 5),
                  ],
                  [
                    "End time",
                    "endTime",
                    (r) => String(r.endTime || "").slice(0, 5),
                  ],
                ]}
              />
            </div>
          </div>
        )
      )}
      {printFrame}
    </div>
  );
}
