import React from "react";

import PrintAssessmentQuestionWiseReport from "../kpi-assessment/PrintAssessmentQuestionWiseReport";

const PrintKPIQuestionWiseReport = () => {
  return (
    <PrintAssessmentQuestionWiseReport
      reportType="kpi"
      title="KPI Question Wise Assessment Report"
      backPath="/kpi-wise-report"
    />
  );
};

export default PrintKPIQuestionWiseReport;
