import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import Button from "@/components/ui/Button";
import Loading from "@/components/Loading";
import LetterHead from "@/components/encaps/print/LetterHead";

import AssessmentReportService from "@/services/AssessmentReportService";
import "./report/assessmentPrint.css";
import AssessmentPrintReportGroups from "./report/components/AssessmentPrintReportGroups";

const PrintAssessmentQuestionWiseReport = ({
  reportType = "kpi",
  title = "Assessment Report",
  backPath = "/kpi-wise-report",
}) => {
  const location = useLocation();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);

  // ============================================================
  // URL FILTERS
  // ============================================================

  const params = new URLSearchParams(location.search);

  const sectorId = params.get("sectorId") || "";
  const departmentId = params.get("departmentId") || "";
  const assessmentId = params.get("assessmentId") || "";
  const assessmentFor = params.get("assessmentFor") || "";
  const weeklyOrMonthly = params.get("weeklyOrMonthly") || "";
  const month = params.get("month") || "";

  // Service bill qualifying percentage
  const serviceBillMinPercentage = params.get("serviceBillMinPercentage") || 80;

  const startDate = params.get("startDate") || "";
  const endDate = params.get("endDate") || "";
  const status = params.get("status") || "";

  // ============================================================
  // GET REPORT
  // ============================================================

  async function getReport() {
    setLoading(true);

    try {
      const data = await new AssessmentReportService().getQuestionWiseReport({
        reportType,
        sectorId,
        departmentId,
        assessmentId,
        assessmentFor,
        weeklyOrMonthly,
        month,
        startDate,
        endDate,
        status,
        serviceBillMinPercentage,
      });

      setReport(data);
    } catch (err) {
      console.log("PRINT REPORT ERROR:", err);
      setReport(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    getReport();
  }, [location.search, reportType]);

  // ============================================================
  // FORMAT FUNCTIONS
  // ============================================================

  function formatMoney(value) {
    if (value === null || value === undefined || value === "") {
      return "-";
    }

    const number = Number(value);

    if (Number.isNaN(number)) {
      return value;
    }

    return number.toLocaleString("en-BD", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
  }

  function formatPercentage(value) {
    return `${Number(value || 0).toFixed(2)}%`;
  }

  function handlePrint() {
    window.print();
  }

  // ============================================================
  // EMPLOYEE SERVICE BILL
  // ============================================================

  function getPayableServiceBill(employee) {
    if (
      employee?.payableServiceBill !== undefined &&
      employee?.payableServiceBill !== null
    ) {
      return Number(employee.payableServiceBill) || 0;
    }

    return Number(employee?.serviceBill) || 0;
  }

  // ============================================================
  // EMPLOYEE MONTHLY PERCENTAGE
  // ============================================================

  function getEmployeePercentage(employee) {
    if (
      employee?.monthlyPercentage !== undefined &&
      employee?.monthlyPercentage !== null
    ) {
      return Number(employee.monthlyPercentage) || 0;
    }

    return Number(employee?.percentage) || 0;
  }

  // ============================================================
  // GROUP SERVICE BILL TOTAL
  // ============================================================

  function getGroupPayableServiceBill(group) {
    if (
      group?.summary?.payableServiceBillTotal !== undefined &&
      group?.summary?.payableServiceBillTotal !== null
    ) {
      return Number(group.summary.payableServiceBillTotal) || 0;
    }

    /*
     * Fallback
     */

    return (group?.employees || []).reduce(
      (total, employee) => total + getPayableServiceBill(employee),
      0
    );
  }

  if (loading) {
    return <Loading />;
  }

  return (
    <>
      {/* ======================================================== */}
      {/* PRINT / PREVIEW CSS */}
      {/* ======================================================== */}

      {/* ======================================================== */}
      {/* SCREEN */}
      {/* ======================================================== */}

      <div className="assessment-print-screen">
        {/* ====================================================== */}
        {/* BUTTONS */}
        {/* ====================================================== */}

        <div className="assessment-print-toolbar">
          <Button
            text="Print"
            icon="heroicons:printer"
            className="bg-success-600 btn-sm"
            onClick={handlePrint}
          />

          <Link to={backPath}>
            <Button
              text="Go Back"
              icon="heroicons:arrow-left"
              className="bg-primary-600 btn-sm"
            />
          </Link>
        </div>

        {/* ====================================================== */}
        {/* A4 PAPER */}
        {/* ====================================================== */}

        <div className="assessment-print-paper">
          {/* ==================================================== */}
          {/* LETTER HEAD */}
          {/* ==================================================== */}

          <div className="assessment-letterhead">
            <LetterHead />
          </div>

          {/* ==================================================== */}
          {/* REPORT TITLE */}
          {/* ==================================================== */}

          <div className="assessment-print-title-row">
            <div>
              <h1 className="assessment-print-title">{title}</h1>

              <div className="assessment-print-subtitle">
                Employee Assessment Performance Report
              </div>
            </div>

            <div className="assessment-print-date">
              <div>
                <strong>Report Type:</strong>{" "}
                {reportType === "performance" ? "Performance" : "KPI"}
              </div>

              <div>
                <strong>Service Bill Minimum:</strong>{" "}
                {serviceBillMinPercentage}%
              </div>

              <div>
                <strong>Printed:</strong>{" "}
                {new Date().toLocaleDateString("en-GB")}
              </div>
            </div>
          </div>

          {/* ==================================================== */}
          {/* OVERALL SUMMARY */}
          {/* ==================================================== */}

          {report?.summary ? (
            <table className="print-table overall-summary">
              <tbody>
                <tr>
                  <SummaryCell
                    label="Assessments"
                    value={report?.summary?.assessmentResultCount || 0}
                  />

                  <SummaryCell
                    label="Unique Employees"
                    value={report?.summary?.uniqueEmployees || 0}
                  />

                  <SummaryCell
                    label="Employee Rows"
                    value={report?.summary?.employeeRows || 0}
                  />

                  <SummaryCell
                    label="Average"
                    value={formatPercentage(report?.summary?.averagePercentage)}
                  />

                  <SummaryCell
                    label="Highest"
                    value={formatPercentage(report?.summary?.highestPercentage)}
                  />

                  <SummaryCell
                    label="Lowest"
                    value={formatPercentage(report?.summary?.lowestPercentage)}
                  />
                </tr>
              </tbody>
            </table>
          ) : null}

          {/* ==================================================== */}
          {/* NO DATA */}
          {/* ==================================================== */}

          {!report?.data?.length ? (
            <div
              style={{
                border: "1px solid #000",
                padding: "30px",
                textAlign: "center",
                fontSize: "12px",
                fontWeight: 600,
              }}
            >
              No report data found.
            </div>
          ) : null}

          {/* ==================================================== */}
          {/* REPORT GROUPS */}
          {/* ==================================================== */}

          {/* Assessment অনুযায়ী employee score ও question details দেখায়। */}
          <AssessmentPrintReportGroups
            report={report}
            title={title}
            formatMoney={formatMoney}
            formatPercentage={formatPercentage}
            getPayableServiceBill={getPayableServiceBill}
            getEmployeePercentage={getEmployeePercentage}
            getGroupPayableServiceBill={getGroupPayableServiceBill}
            serviceBillMinPercentage={serviceBillMinPercentage}
          />

          {/* FINAL FOOTER */}
          {/* ==================================================== */}

          <div className="final-report-footer">
            <span>Demo Company</span>

            <span>{title}</span>

            <span>Printed: {new Date().toLocaleString("en-GB")}</span>
          </div>
        </div>
      </div>
    </>
  );
};

// ============================================================
// INFO CELL
// ============================================================

const InfoCell = ({ label, value }) => {
  return (
    <td>
      <span className="info-label">{label}:</span> {value}
    </td>
  );
};

// ============================================================
// SUMMARY CELL
// ============================================================

const SummaryCell = ({ label, value }) => {
  return (
    <td>
      <span className="summary-label">{label}:</span>

      <span className="summary-value">{value}</span>
    </td>
  );
};

export default PrintAssessmentQuestionWiseReport;
