import useAssessmentReportData from "./hooks/useAssessmentReportData";
import AssessmentReportFilters from "./components/AssessmentReportFilters";
import AssessmentReportGroups from "./components/AssessmentReportGroups";
import QuestionDetailsModal from "./components/QuestionDetailsModal";
import CompactStat from "./components/CompactStat";

import Loading from "@/components/Loading";

const AssessmentQuestionWiseReport = ({
  reportType = "kpi",
  title = "Assessment Report",
}) => {
  // ==========================================================
  // Supplement Data
  // ==========================================================

  const model = useAssessmentReportData(reportType);
  const {
    loading,
    report,
    formatMoney,
    formatPercentage,
    getServiceBillInfo,
    openQuestionDetails,
    questionModalOpen,
    selectedQuestionGroup,
    closeQuestionDetails,
  } = model;
  if (loading) {
    return <Loading />;
  }

  return (
    <div className="space-y-3">
      {/* ====================================================== */}
      {/* PAGE TITLE */}
      {/* ====================================================== */}

      <div className="flex items-center justify-between print:hidden">
        <div>
          <h4 className="text-xl font-semibold leading-tight">{title}</h4>

          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Employee assessment and performance analysis
          </p>
        </div>

        {/* {report?.data?.length > 0 ? (
          <Button
            text='Print'
            icon='heroicons:printer'
            className='bg-success-600 btn-sm'
            onClick={handlePrint}
          />
        ) : null} */}
      </div>

      {/* ====================================================== */}
      {/* FILTER PANEL */}
      {/* ====================================================== */}

      <AssessmentReportFilters model={model} />

      {/* ====================================================== */}
      {/* OVERALL SUMMARY */}
      {/* ====================================================== */}

      {report ? (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 border border-slate-600 rounded-md overflow-hidden">
          <CompactStat
            label="Assessments"
            value={report?.summary?.assessmentResultCount || 0}
          />

          <CompactStat
            label="Unique Employee"
            value={report?.summary?.uniqueEmployees || 0}
          />

          <CompactStat
            label="Employee Rows"
            value={report?.summary?.employeeRows || 0}
          />

          <CompactStat
            label="Average"
            value={formatPercentage(report?.summary?.averagePercentage)}
          />

          <CompactStat
            label="Highest"
            value={formatPercentage(report?.summary?.highestPercentage)}
          />

          <CompactStat
            label="Lowest"
            value={formatPercentage(report?.summary?.lowestPercentage)}
          />
        </div>
      ) : null}

      {/* ====================================================== */}
      {/* NO DATA */}
      {/* ====================================================== */}

      {report && report?.data?.length === 0 ? (
        <div className="border border-slate-600 rounded-md py-6 text-center text-sm">
          No report data found.
        </div>
      ) : null}

      {/* ====================================================== */}
      {/* REPORT GROUPS */}
      {/* ====================================================== */}

      <AssessmentReportGroups
        report={report}
        title={title}
        formatMoney={formatMoney}
        formatPercentage={formatPercentage}
        getServiceBillInfo={getServiceBillInfo}
        openQuestionDetails={openQuestionDetails}
      />

      {/* ====================================================== */}
      {/* QUESTION DETAILS MODAL */}
      {/* ====================================================== */}

      <QuestionDetailsModal
        open={questionModalOpen}
        group={selectedQuestionGroup}
        onClose={closeQuestionDetails}
      />
    </div>
  );
};

export default AssessmentQuestionWiseReport;
