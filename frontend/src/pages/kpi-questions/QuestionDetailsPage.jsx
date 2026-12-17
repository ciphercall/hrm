import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import KPIQuestionService from "@/services/KPIQuestionService";
import usePrintView from "@/hooks/usePrintView";
import { Back, Section } from "../bazar/BazarCommon";
import { departmentName, audienceLabels } from "./questionFields";
import "./Questions.css";
export default function QuestionDetailsPage() {
  const { id } = useParams(),
    [row, setRow] = useState(null),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0),
    { printRef, printView, printFrame } = usePrintView({
      title: "KPI Question Details",
    });
  useEffect(() => {
    let active = true;
    setError("");
    new KPIQuestionService()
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
          <h1>KPI QUESTION DETAILS</h1>
          <p>Question, department, marks and audiences.</p>
        </div>
        <div className="employee-heading-actions">
          <Back to="/kpi-questions" />
          <Renderer permissions={[permissions.kpiQuestion.print]}>
            <button
              type="button"
              className="employee-button"
              disabled={!row}
              onClick={printView}
            >
              Print
            </button>
          </Renderer>
          <Renderer permissions={[permissions.kpiQuestion.update]}>
            <Link
              className="employee-button primary"
              to={"/kpi-questions-update/" + id}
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
            title={`Question #${row.id}`}
            fields={[
              ["Question", row.question],
              ["Department", departmentName(row)],
              ["Type", row.kpiOrPerformanceQue],
              ["Marks", row.perQueMark],
              ["Question for", audienceLabels(row).join(" · ") || "—"],
            ]}
          />
        </div>
      )}
      {printFrame}
    </div>
  );
}
