import React, { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import EmployeeFacilityService from "@/services/EmployeeFacilityService";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import usePrintView from "@/hooks/usePrintView";
import { employeeName, value, dateLabel, yesNo, money } from "./facilityFields";
import { sectorLabelOf } from "../../utils/sectorDisplay.js";
import "../employees/css/Employees.css";
import "@/components/ui/BackButton.css";
import "./EmployeeFacility.css";
function Section({ title, fields }) {
  return (
    <section className="employee-detail-section">
      <h2>{title}</h2>
      <dl>
        {fields.map(([label, input]) => (
          <div key={label} className={label === "Notes" ? "facility-wide" : ""}>
            <dt>{label}</dt>
            <dd>{value(input)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
function View({ id }) {
  const [zones, setZones] = useState([]);
  const [row, setRow] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  const { printRef, printView, printFrame } = usePrintView({
    title: row
      ? `Employee facility · ${employeeName(row)}`
      : "Employee facility details",
    printStyles:
      ".employee-detail-section { break-inside: avoid; border: 1px solid #bbb; background: white; color: black; } .employee-profile { background: white; color: black; } .employee-detail-section dt { color: #555; } .shared-print-letterhead { margin-bottom: 6pt; padding-bottom: 6pt; } .shared-print-signatures { margin-top: 18pt; padding: 0 6pt; } @page { size: A4 portrait; margin: 8mm; }",
  });
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new EmployeeFacilityService()
      .getOne(id)
      .then((data) => {
        if (!data) throw new Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active) setError("Unable to load employee facility. Please retry.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, retry]);
  useEffect(() => {
    let active = true;

    new EmployeeFacilityService()
      .getZoneList()
      .then((data) => {
        if (active) {
          setZones(Array.isArray(data) ? data : []);
        }
      })
      .catch((err) => {
        console.error("Failed to load zones:", err);
      });

    return () => {
      active = false;
    };
  }, []);
  const zoneName = (() => {
    if (row?.zoneId == null || row.zoneId === "") return "—";

    const zone = zones.find((item) => String(item.id) === String(row.zoneId));

    return zone?.zoneName || `Zone ID: ${row.zoneId}`;
  })();
  return (
    <div className="employee-details-page">
      <header className="employee-page-heading">
        <div>
          <h1>Employee facility details</h1>
          <p>Employee assignment, salary, benefits and leave information.</p>
        </div>
        <div className="employee-heading-actions">
          <Link
            className="employee-button back-arrow-button"
            to="/employee-facility"
          >
            <span className="back-arrow-icon">
              <Icon icon="heroicons:arrow-left" />
            </span>
            Back
          </Link>
          <Renderer permissions={[permissions.employeeFacility.print]}>
            <button
              className="employee-button"
              onClick={printView}
              disabled={!row || loading}
            >
              <Icon icon="heroicons:printer" />
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.employeeFacility.update]}>
            <Link
              className="employee-button primary"
              to={`/update-employee-facility/${id}`}
            >
              <Icon icon="heroicons:pencil-square" />
              Edit
            </Link>
          </Renderer>
        </div>
      </header>
      {loading ? (
        <div className="employee-form-skeleton" role="status">
          Loading facility details…
          {Array.from(
            {
              length: 6,
            },
            (_, i) => (
              <span key={i} />
            )
          )}
        </div>
      ) : error ? (
        <div className="employee-error" role="alert">
          {error}
          <button onClick={() => setRetry((current) => current + 1)}>
            Retry
          </button>
        </div>
      ) : (
        row && (
          <div
            ref={printRef}
            className="employee-print-view facility-print-view"
          >
            <section className="employee-profile">
              <span className="facility-profile-icon">
                <Icon icon="heroicons:building-office-2" />
              </span>
              <div>
                <span className="employee-eyebrow">FACILITY #{row.id}</span>
                <h2>{employeeName(row)}</h2>
                <p>
                  {value(row.employee?.emp_id)} · {value(row.designation?.name)}
                </p>
              </div>
              <span className="employee-status">{value(row.status)}</span>
            </section>
            <div className="employee-detail-grid">
              <Section
                title="Employee & assignment"
                fields={[
                  ["Employee", employeeName(row)],
                  ["Employee ID", row.employee?.emp_id],
                  ["Employee type", row.employeeType],
                  ["Company", row.company?.nameEn],
                  ["Department", row.department?.name],
                  ["Designation", row.designation?.name],
                  ["Sector", sectorLabelOf(row.sector)],
                  ["Zone", zoneName],
                  ["Shift", row.shift?.shiftName],
                  ["Facility date", dateLabel(row.fDate)],
                  ["Joining date", dateLabel(row.jDate)],
                ]}
              />
              <Section
                title="Salary information"
                fields={[
                  ["Gross salary", money(row.sGross)],
                  ["Basic salary", money(row.basics)],
                  ["House allowance", money(row.houses)],
                  ["Medical allowance", money(row.medicals)],
                  ["Food allowance", money(row.foods)],
                  ["Mobile bill", money(row.mobileBill)],
                  ["TADA Bill", money(row.tadaBill)],
                ]}
              />
              <Section
                title="Benefits & eligibility"
                fields={[
                  ["Sales person", yesNo(row.isSalesPerson)],
                  ["From farm", yesNo(row.isFromFarm)],
                  ["Provident fund", yesNo(row.pf)],
                  ["Loan available", yesNo(row.loanF)],
                  ["Mess", yesNo(row.mess)],
                  ["Quarter", yesNo(row.quarter)],
                  ["Service bill", money(row.serviceBill)],
                  ["Probation period", row.probationPeriod],
                ]}
              />
              <Section
                title="Leave, payment & notes"
                fields={[
                  ["Total leave", row.tLeave],
                  ["Eligible leaves", row.eligibleLeaves],
                  ["Tax", money(row.tax)],
                  ["Other deductions", money(row.others)],
                  ["Other payable", money(row.othersPayable)],
                  ["Payment method", row.paymentMethod],
                  ["Created by", row.crBy],
                  ["Approved by", row.appBy],
                  ["Status", row.status],
                  ["Notes", row.note],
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
export default function EmployeeFacilityDetails() {
  const { id } = useParams();
  return <View key={id} id={id} />;
}
