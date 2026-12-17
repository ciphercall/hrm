import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import dayjs from "dayjs";
import HrSettingService from "@/services/HrSettingService";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";
import usePrintView from "@/hooks/usePrintView";
import "./HrSetting.css";

const fields = [
  ["Loan interest", "loanInt"],
  ["PF interest", "pfInterest"],
  ["PF profit", "pfProfit"],
  ["Worker overtime rate", "workerOverTimeRate"],
  ["Officer overtime rate", "officerOverTimeRate"],
  ["Total holiday", "totalHoliday"],
  ["Guest meal rate", "guestMealRate"],
  ["Worker meal rate", "workerMealRate"],
  ["Head office meal rate", "hOfficeEmpMealRate"],
  ["Mess deposit amount", "messDepositAmount"],
  ["Probation period", "probationPeriod"],
  ["Effective date", "goDate"],
  ["Others", "others"],
  ["Note", "note"],
  ["Created by", "crBy"],
  ["Status", "status"],
];
const printStyles =
  ".hr-setting-profile,.hr-setting-info-section{break-inside:avoid;border:1px solid #bbb;background:#fff;color:#000;box-shadow:none}.hr-setting-profile{margin-bottom:12pt}.hr-setting-profile h2,.hr-setting-info-section h2{color:#000}.hr-setting-profile p,.hr-setting-info-section dd{color:#111}.hr-setting-info-section dt{color:#555}@page{size:A4 portrait;margin:8mm}";

/** Shows missing values consistently and formats the effective date for details. */
function displayValue(row, key) {
  if (key === "goDate")
    return row[key] && dayjs(row[key]).isValid()
      ? dayjs(row[key]).format("DD MMMM YYYY")
      : "—";
  return row[key] == null || row[key] === "" ? "—" : String(row[key]);
}

/** Renders a labeled group of HR setting values. */
function HrSettingSection({ title, items, row }) {
  return (
    <section className="employee-detail-section hr-setting-info-section">
      <h2>{title}</h2>
      <dl>
        {items.map(([label, key]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd>{displayValue(row, key)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Shows the HR setting identity and its effective date/status summary. */
function HrSettingProfile({ row }) {
  const effectiveDate =
    row.goDate && dayjs(row.goDate).isValid()
      ? `Effective ${dayjs(row.goDate).format("DD MMM YYYY")}`
      : "HR configuration record";

  return (
    <section className="employee-profile hr-setting-profile">
      <div className="hr-setting-profile-mark">
        <Icon icon="heroicons:cog-6-tooth" />
      </div>
      <div>
        <span className="employee-eyebrow">HR SETTING #{row.id}</span>
        <h2>Organization policy defaults</h2>
        <p>{effectiveDate}</p>
      </div>
      <span
        className={`employee-status is-${String(row.status || "unknown").toLowerCase()}`}
      >
        {row.status || "Status unavailable"}
      </span>
    </section>
  );
}

/** Loads a setting and presents detail, retry, edit, and print actions. */
function HrSettingDetails({ id }) {
  const [row, setRow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: row ? `HR setting · ${id}` : "HR setting details",
    printStyles,
  });

  // Fetch the selected setting and ignore responses after navigating away.
  useEffect(() => {
    let active = true;
    setRow(null);
    setLoading(true);
    setError("");
    new HrSettingService()
      .getOne(id)
      .then((data) => {
        if (!data?.id) throw new Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active)
          setError("Unable to load HR setting details. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, retry]);

  return (
    <div className="employee-details-page hr-setting-page">
      <header className="employee-page-heading">
        <div>
          <span className="employee-eyebrow">HR SETTINGS</span>
          <h1>HR setting details</h1>
          <p>Organization-wide rates and policy defaults.</p>
        </div>
        <div className="employee-heading-actions">
          <Link to="/hrsetting" className="employee-button back-arrow-button">
            <Icon icon="heroicons:arrow-left" />
            Back
          </Link>
          <Renderer permissions={[permissions.hrSetting.print]}>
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
          <Renderer permissions={[permissions.hrSetting.update]}>
            <Link
              className="employee-button primary"
              to={`/hrsetting-edit/${id}`}
            >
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
          Loading HR setting…
          {Array.from({ length: 3 }, (_, index) => (
            <span key={index} />
          ))}
        </div>
      ) : row ? (
        <div className="employee-print-view" ref={printRef}>
          <HrSettingProfile row={row} />
          <div className="employee-detail-grid hr-setting-detail-grid">
            <HrSettingSection
              title="Financial rates"
              row={row}
              items={fields.slice(0, 6)}
            />
            <HrSettingSection
              title="Meal & benefits"
              row={row}
              items={fields.slice(6, 11)}
            />
            <HrSettingSection
              title="Record information"
              row={row}
              items={fields.slice(11)}
            />
          </div>
        </div>
      ) : null}
      {printFrame}
    </div>
  );
}

/** Re-mounts the details state when the route points at a different setting. */
export default function HrSettingDetailsPage() {
  const { id } = useParams();
  return <HrSettingDetails key={id} id={id} />;
}
