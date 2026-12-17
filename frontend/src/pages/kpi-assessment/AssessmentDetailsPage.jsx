import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import KPIAssessmentService from "@/services/KPIAssessmentService";
import usePrintView from "@/hooks/usePrintView";
import { Back, Section } from "../bazar/BazarCommon";
import { departmentName, sectorName } from "./assessmentFields";
import "./Assessment.css";
export default function AssessmentDetailsPage() {
  const { id } = useParams(),
    [row, setRow] = useState(null),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0),
    { printRef, printView, printFrame } = usePrintView({
      title: "KPI Assessment Details",
    });
  useEffect(() => {
    let active = true;
    setError("");
    new KPIAssessmentService()
      .getOne(id)
      .then((data) => {
        if (!data?.id) throw Error();
        if (active) setRow(data);
      })
      .catch(() => {
        if (active) setError("Unable to load question details.");
      });
    return () => {
      active = false;
    };
  }, [id, retry]);
  return (
    <div className="employee-details-page">
      <header className="employee-page-heading">
        <div>
          <h1>KPI ASSESSMENT DETAILS</h1>
          <p>Question, department, marks and audiences.</p>
        </div>
        <div className="employee-heading-actions">
          <Back to="/kpi-assessments" />
          <Renderer permissions={[permissions.assessment.print]}>
            <button
              type="button"
              className="employee-button"
              disabled={!row}
              onClick={printView}
            >
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.assessment.update]}>
            <Link
              className="employee-button primary"
              to={"/kpi-assessments-update/" + id}
            >
              Edit
            </Link>
          </Renderer>
        </div>
      </header>
      {error ? (
        <div role="alert" className="employee-error">
          {error}
          <button onClick={() => setRetry((n) => n + 1)}>Retry</button>
        </div>
      ) : !row ? (
        <p role="status">Loading details…</p>
      ) : (
        <div ref={printRef}>
          <Section
            title={`Assessment #${row.id}`}
            fields={[
              ["Name", row.name],
              ["Sector", sectorName(row)],
              ["Department", departmentName(row)],
              ["Audience", row.assessmentFor],
              ["Period", row.month],
              ["Frequency", row.weeklyOrMonthly],
              ["Total marks", row.totalMark],
              ["Status", row.status],
            ]}
          />
        </div>
      )}
      {printFrame}
    </div>
  );
}
